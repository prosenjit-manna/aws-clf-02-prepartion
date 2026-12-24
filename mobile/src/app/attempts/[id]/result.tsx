import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnswerOptions } from "@/components/answer-options";
import { DomainBars } from "@/components/domain-bars";
import { Explanation } from "@/components/explanation";
import { Missing } from "@/components/missing";
import { PassLabel } from "@/components/submission-list";
import { Button, Card, Choices, Txt } from "@/components/ui";
import { DOMAINS, PASS_PERCENT, domainName } from "@/lib/domains";
import { getAttempt, percent, reviewQuestions, type Attempt, type ReviewQuestion } from "@/lib/exam";
import { formatDateTime, formatDuration } from "@/lib/format";
import { useColors } from "@/lib/theme";

const FILTERS = {
  all: { label: "All", empty: "No questions.", keep: () => true },
  wrong: {
    label: "Wrong",
    empty: "No wrong answers.",
    keep: (q: ReviewQuestion) => q.isCorrect === false && q.selected !== "",
  },
  blank: {
    label: "Not attempted",
    empty: "You attempted every question.",
    keep: (q: ReviewQuestion) => q.isCorrect === null || q.selected === "",
  },
  flagged: { label: "Flagged", empty: "You did not flag any questions.", keep: (q: ReviewQuestion) => q.flagged },
};
type Filter = keyof typeof FILTERS;

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [attempt] = useState(() => getAttempt(Number(id)));
  if (!attempt) return <Missing />;
  if (attempt.status !== "submitted") return <Redirect href={`/attempts/${attempt.id}`} />;
  return <Result attempt={attempt} />;
}

function Review({ question: q }: { question: ReviewQuestion }) {
  return (
    <Card>
      <View>
        <Txt kind="small" color="muted">
          Question {q.position}, {domainName(q.domain)}
        </Txt>
        <Txt kind="small" color={q.isCorrect ? "good" : q.isCorrect === false ? "bad" : "muted"} style={{ fontWeight: "600" }}>
          {q.isCorrect
            ? "✓ Correct"
            : q.isCorrect === false
              ? q.selected
                ? "✗ Wrong"
                : "✗ Not attempted"
              : "Not attempted, not counted"}
          {q.flagged && <Txt kind="small" color="flag">{"  "}⚑ Flagged</Txt>}
        </Txt>
      </View>
      <Txt kind="strong">{q.text}</Txt>
      <AnswerOptions options={q.options} correct={q.reveal.correct} selected={q.selected} />
      <Explanation {...q.reveal} />
    </Card>
  );
}

function Result({ attempt }: { attempt: Attempt }) {
  const router = useRouter();
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  const [questions] = useState(() => reviewQuestions(attempt));
  const [filter, setFilter] = useState<Filter>("all");

  const isExam = attempt.mode === "exam";
  const score = attempt.score ?? 0;
  const submittedAt = attempt.submitted_at ?? attempt.started_at;
  const ranOut = attempt.expires_at !== null && submittedAt >= attempt.expires_at;
  const scores = DOMAINS.map(({ id: domain }) => {
    const counted = questions.filter((q) => q.domain === domain && q.isCorrect !== null);
    return { domain, correct: counted.filter((q) => q.isCorrect).length, total: counted.length };
  }).filter((s) => s.total > 0);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.page }}
      contentContainerStyle={{ padding: 16, paddingBottom: bottom + 24, gap: 12 }}
      data={questions.filter(FILTERS[filter].keep)}
      keyExtractor={(q) => String(q.position)}
      renderItem={({ item }) => <Review question={item} />}
      ListEmptyComponent={<Txt color="muted">{FILTERS[filter].empty}</Txt>}
      ListHeaderComponent={
        <View style={{ gap: 16, marginBottom: 4 }}>
          <Card>
            <Txt kind="heading">{isExam ? "Exam result" : "Practice result"}</Txt>
            <Txt style={{ fontSize: 52, lineHeight: 60, fontWeight: "700" }}>{percent(score, attempt.total)}%</Txt>
            <Txt>
              {score} of {attempt.total} correct{"  "}
              {isExam && <PassLabel correct={score} total={attempt.total} />}
            </Txt>
            <Txt kind="small" color="muted">
              {formatDateTime(submittedAt)}, {formatDuration(submittedAt - attempt.started_at)} used.
              {ranOut && " Time ran out, so the exam was submitted for you."}
              {isExam && ` Pass mark ${PASS_PERCENT}%.`}
            </Txt>
            <Button label="Back to home" onPress={() => router.dismissTo("/")} />
          </Card>
          <Card>
            <Txt kind="heading">Score by domain</Txt>
            <DomainBars scores={scores} />
          </Card>
          <Txt kind="heading">Review</Txt>
          <Choices<Filter>
            label="Show"
            value={filter}
            onChange={setFilter}
            items={(Object.keys(FILTERS) as Filter[]).map((key) => ({
              value: key,
              text: `${FILTERS[key].label} (${questions.filter(FILTERS[key].keep).length})`,
            }))}
          />
        </View>
      }
    />
  );
}
