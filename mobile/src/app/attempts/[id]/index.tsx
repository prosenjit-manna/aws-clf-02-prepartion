import { Redirect, Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, View, type ScrollViewInstance } from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { AnswerOptions } from "@/components/answer-options";
import { Explanation } from "@/components/explanation";
import { Missing } from "@/components/missing";
import { Button, Txt } from "@/components/ui";
import { domainName } from "@/lib/domains";
import {
  ClosedError,
  ExamError,
  checkAnswer,
  getAttempt,
  liveQuestions,
  saveAnswer,
  setFlag,
  submitAttempt,
  type Attempt,
  type LiveQuestion,
} from "@/lib/exam";
import { useColors } from "@/lib/theme";

const PICK_WORD: Record<number, string> = { 2: "two", 3: "three" };

export default function AttemptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [attempt] = useState(() => getAttempt(Number(id)));
  if (!attempt) return <Missing />;
  if (attempt.status === "submitted") return <Redirect href={`/attempts/${attempt.id}/result`} />;
  return <Runner attempt={attempt} />;
}

/** Counts down to the stored end time, so it is right again after the app was in the background. */
function Countdown({ expiresAt, onEnd }: { expiresAt: number; onEnd: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, expiresAt - Date.now()));
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setLeft(Math.max(0, expiresAt - now));
      if (now >= expiresAt) {
        clearInterval(timer);
        end.current();
      }
    }, 500);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const seconds = Math.ceil(left / 1000);
  return (
    <Txt kind="strong" accessibilityRole="timer" color={seconds <= 300 ? "bad" : "ink"}>
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} left
    </Txt>
  );
}

function Runner({ attempt }: { attempt: Attempt }) {
  const { id, mode } = attempt;
  const isExam = mode === "exam";
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const [questions, setQuestions] = useState(() => liveQuestions(attempt));
  const [index, setIndex] = useState(() =>
    Math.max(0, questions.findIndex((q) => (isExam ? !q.selected : !q.reveal))),
  );
  const [listOpen, setListOpen] = useState(false);

  const question = questions[index];
  const last = index === questions.length - 1;
  const isDone = (q: LiveQuestion) => (isExam ? q.selected !== "" : q.reveal !== null);
  const done = questions.filter(isDone).length;
  const blank = questions.length - done;
  const flagged = questions.filter((q) => q.flagged).length;
  const finishLabel = isExam ? "Submit exam" : "Finish practice";

  const showResult = () => router.replace(`/attempts/${id}/result`);

  function update(change: Partial<LiveQuestion>) {
    setQuestions((all) => all.map((q) => (q.position === question.position ? { ...q, ...change } : q)));
  }

  /** Runs a database change. Opens the result if the attempt has closed in the meantime. */
  function run(work: () => void) {
    try {
      work();
    } catch (error) {
      if (error instanceof ClosedError) showResult();
      else if (error instanceof ExamError) Alert.alert("Not done", error.message);
      else throw error;
    }
  }

  function goTo(next: number) {
    setListOpen(false);
    setIndex(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  function choose(letter: string) {
    const { position, selected, pick } = question;
    const chosen = selected.includes(letter);
    if (pick > 1 && !chosen && selected.length >= pick) return;
    const next = pick === 1 ? letter : chosen ? selected.replace(letter, "") : [...selected, letter].sort().join("");
    if (next === selected) return;
    run(() => {
      if (isExam) saveAnswer(id, position, next);
      update({ selected: next });
    });
  }

  function submit() {
    run(() => {
      submitAttempt(id);
      showResult();
    });
  }

  function confirmSubmit() {
    setListOpen(false);
    const missing =
      blank === 0
        ? "You answered every question."
        : isExam
          ? `${blank} of ${questions.length} questions have no answer and will count as wrong.`
          : `${blank} of ${questions.length} questions have no checked answer. They will not count.`;
    Alert.alert(
      isExam ? "Submit this exam?" : "Finish this session?",
      flagged > 0 ? `${missing} ${flagged} flagged for review.` : missing,
      [
        { text: "Keep going", style: "cancel" },
        { text: finishLabel, onPress: submit },
      ],
    );
  }

  const right = question.reveal?.correct === question.selected;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <Stack.Screen options={{ title: isExam ? "Exam" : "Practice" }} />
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          columnGap: 16,
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.card,
        }}
      >
        <Txt color="muted">
          {done} of {questions.length} answered
        </Txt>
        {attempt.expires_at !== null && <Countdown expiresAt={attempt.expires_at} onEnd={submit} />}
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <Txt kind="small" color="muted" style={{ flex: 1 }}>
            Question {index + 1} of {questions.length}
            {!isExam && `, ${domainName(question.domain)}`}
          </Txt>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Flag for review"
            accessibilityState={{ selected: question.flagged }}
            onPress={() =>
              run(() => {
                setFlag(id, question.position, !question.flagged);
                update({ flagged: !question.flagged });
              })
            }
            style={{
              minHeight: 44,
              paddingHorizontal: 12,
              justifyContent: "center",
              borderRadius: 8,
              backgroundColor: question.flagged ? colors.flagSoft : undefined,
            }}
          >
            <Txt kind="small" color={question.flagged ? "flag" : "muted"} style={{ fontWeight: "600" }}>
              ⚑ {question.flagged ? "Flagged" : "Flag"}
            </Txt>
          </Pressable>
        </View>

        <Txt kind="strong" accessibilityRole="header" style={{ fontSize: 18, lineHeight: 27 }}>
          {question.text}
        </Txt>

        {question.reveal ? (
          <AnswerOptions options={question.options} correct={question.reveal.correct} selected={question.selected} />
        ) : (
          <View style={{ gap: 8 }}>
            <Txt kind="small" color="muted">
              {question.pick === 1
                ? "Choose one answer"
                : `Choose ${PICK_WORD[question.pick] ?? question.pick} answers (${question.selected.length} chosen)`}
            </Txt>
            {question.options.map(({ letter, text }) => {
              const checked = question.selected.includes(letter);
              const full = question.pick > 1 && !checked && question.selected.length >= question.pick;
              return (
                <Pressable
                  key={letter}
                  accessibilityRole={question.pick === 1 ? "radio" : "checkbox"}
                  accessibilityState={{ checked, disabled: full }}
                  accessibilityLabel={`${letter}. ${text}`}
                  disabled={full}
                  onPress={() => choose(letter)}
                  style={{
                    flexDirection: "row",
                    gap: 12,
                    minHeight: 48,
                    padding: 12,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: checked ? colors.accent : colors.line,
                    backgroundColor: checked ? colors.accentSoft : colors.card,
                    opacity: full ? 0.6 : 1,
                  }}
                >
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      marginTop: 2,
                      alignItems: "center",
                      justifyContent: "center",
                      borderWidth: 2,
                      borderRadius: question.pick === 1 ? 10 : 4,
                      borderColor: checked ? colors.accent : colors.muted,
                      backgroundColor: checked ? colors.accent : undefined,
                    }}
                  >
                    {checked && (
                      <Txt color="accentInk" style={{ fontSize: 12, lineHeight: 15, fontWeight: "700" }}>
                        ✓
                      </Txt>
                    )}
                  </View>
                  <Txt kind="strong">{letter}</Txt>
                  <Txt style={{ flex: 1 }}>{text}</Txt>
                </Pressable>
              );
            })}
          </View>
        )}

        {!isExam && !question.reveal && (
          <Button
            primary
            label="Check answer"
            disabled={question.selected.length !== question.pick}
            onPress={() => run(() => update({ reveal: checkAnswer(id, question.position, question.selected) }))}
          />
        )}
        {question.reveal && (
          <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
            <Txt kind="strong" color={right ? "good" : "bad"}>
              {right ? "✓ Correct" : `✗ Not correct. The answer is ${[...question.reveal.correct].join(", ")}.`}
            </Txt>
            <Explanation {...question.reveal} />
          </View>
        )}
      </ScrollView>

      <View
        style={{
          flexDirection: "row",
          gap: 8,
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: Math.max(insets.bottom, 10),
          borderTopWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.card,
        }}
      >
        <Button label="Previous" disabled={index === 0} onPress={() => goTo(index - 1)} style={{ flex: 1 }} />
        <Button label="All" onPress={() => setListOpen(true)} />
        {last ? (
          <Button primary label="Finish" onPress={confirmSubmit} style={{ flex: 1 }} />
        ) : (
          <Button primary={isExam || question.reveal !== null} label="Next" onPress={() => goTo(index + 1)} style={{ flex: 1 }} />
        )}
      </View>

      <Modal
        visible={listOpen}
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setListOpen(false)}
      >
        {/* A modal is its own window, so it measures its own safe area. */}
        <SafeAreaProvider>
          <SafeAreaView style={{ flex: 1, backgroundColor: colors.page }}>
            <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
              <Txt kind="heading">All questions</Txt>
              <Txt kind="small" color="muted">
                Shaded questions are answered. ⚑ marks flagged ones.
              </Txt>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {questions.map((q, i) => (
                  <Pressable
                    key={q.position}
                    accessibilityRole="button"
                    accessibilityLabel={`Question ${i + 1}, ${isDone(q) ? "answered" : "not answered"}${q.flagged ? ", flagged" : ""}`}
                    accessibilityState={{ selected: i === index }}
                    onPress={() => goTo(i)}
                    style={{
                      width: 52,
                      height: 48,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 6,
                      borderWidth: i === index ? 3 : 1,
                      borderColor: i === index || isDone(q) ? colors.accent : colors.line,
                      backgroundColor: isDone(q) ? colors.accentSoft : colors.card,
                    }}
                  >
                    <Txt kind="small" style={isDone(q) && { fontWeight: "600" }}>
                      {i + 1}
                      {q.flagged && (
                        <Txt kind="small" color="flag">
                          {" "}
                          ⚑
                        </Txt>
                      )}
                    </Txt>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <View style={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10 }}>
              <Button label="Back to question" onPress={() => setListOpen(false)} />
              <Button primary label={finishLabel} onPress={confirmSubmit} />
            </View>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}
