import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";
import { SubmissionRow, attemptName } from "@/components/submission-list";
import { Button, Card, Choices, TabScreen, Txt } from "@/components/ui";
import { DOMAINS, EXAM_MINUTES, EXAM_TOTAL, PASS_PERCENT, PRACTICE_COUNTS, type Progress } from "@/lib/domains";
import { ExamError, questionProgress, remainingMs, startExam, startPractice } from "@/lib/exam";
import { formatDateTime, formatDuration } from "@/lib/format";
import { openAttempts, submissions } from "@/lib/queries";
import { useFocusData } from "@/lib/use-focus-data";

function read() {
  const progress = questionProgress(null);
  return {
    wrong: progress.filter((q) => q.progress === "wrong").length,
    unseen: progress.filter((q) => q.progress === "new").length,
    open: openAttempts().map((a) => ({ ...a, left: remainingMs(a) })),
    latest: submissions(null, 5),
  };
}

export default function Home() {
  const router = useRouter();
  const { wrong, unseen, open, latest } = useFocusData(read);
  const [domain, setDomain] = useState<number | null>(null);
  const [count, setCount] = useState(PRACTICE_COUNTS[0]);
  const [only, setOnly] = useState<Progress | null>(null);

  function start(create: () => number) {
    try {
      router.push(`/attempts/${create()}`);
    } catch (error) {
      if (!(error instanceof ExamError)) throw error;
      Alert.alert("Nothing to practise", error.message);
    }
  }

  return (
    <TabScreen title="CLF-C02 practice">
      {wrong + unseen > 0 ? (
        <View style={{ gap: 8 }}>
          <Txt>New sessions favour questions you last got wrong or have not attempted.</Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button
              label={`Wrong (${wrong})`}
              onPress={() => router.navigate({ pathname: "/questions", params: { progress: "wrong" } })}
            />
            <Button
              label={`Not attempted (${unseen})`}
              onPress={() => router.navigate({ pathname: "/questions", params: { progress: "new" } })}
            />
          </View>
        </View>
      ) : (
        <Txt>Your latest answer to every question is right, so new sessions pick from all of them.</Txt>
      )}

      {open.length > 0 && (
        <View style={{ gap: 12 }}>
          <Txt kind="heading">In progress</Txt>
          {open.map((a) => (
            <Card key={a.id}>
              <View>
                <Txt kind="strong">{attemptName(a)}</Txt>
                <Txt kind="small" color="muted">
                  Started {formatDateTime(a.started_at)}, {a.answered} of {a.total} answered
                  {a.left !== null && `, ${formatDuration(a.left)} left`}
                </Txt>
              </View>
              <Button label="Resume" onPress={() => router.push(`/attempts/${a.id}`)} />
            </Card>
          ))}
        </View>
      )}

      <Card>
        <Txt kind="heading">Exam</Txt>
        <Txt>
          {EXAM_TOTAL} random questions in {EXAM_MINUTES} minutes. You see the answers after you submit. The clock keeps
          running if you leave the app.
        </Txt>
        <View>
          {DOMAINS.map((d) => (
            <View key={d.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Txt kind="small" color="muted" style={{ flex: 1 }}>
                {d.name}
              </Txt>
              <Txt kind="small" color="muted">
                {d.examCount}
              </Txt>
            </View>
          ))}
        </View>
        <Button primary label="Start exam" onPress={() => start(startExam)} />
      </Card>

      <Card style={{ gap: 16 }}>
        <Txt kind="heading">Practice</Txt>
        <Txt>No time limit. You see the answer, and an explanation if there is one, after each question.</Txt>
        <Choices
          label="Domain"
          value={domain}
          onChange={setDomain}
          items={[{ value: null, text: "All domains" }, ...DOMAINS.map((d) => ({ value: d.id, text: d.name }))]}
        />
        <Choices
          label="Number of questions"
          value={count}
          onChange={setCount}
          items={PRACTICE_COUNTS.map((n) => ({ value: n, text: String(n) }))}
        />
        <Choices
          label="Question type"
          value={only}
          onChange={setOnly}
          items={[
            { value: null, text: "Mixed, wrong and not attempted first" },
            { value: "wrong", text: "Only wrong" },
            { value: "new", text: "Only not attempted" },
          ]}
        />
        <Button label="Start practice" onPress={() => start(() => startPractice(domain, count, only))} />
      </Card>

      <View style={{ gap: 12 }}>
        <Txt kind="heading">Latest results</Txt>
        {latest.length === 0 && (
          <Txt color="muted">Your scores will show here once you submit an exam or finish a practice session.</Txt>
        )}
        {latest.map((item) => (
          <SubmissionRow key={item.id} item={item} />
        ))}
        <Txt kind="small" color="muted">
          The pass mark here is {PASS_PERCENT}% correct. AWS uses a scaled score of 700 out of 1,000, so treat it as a
          guide.
        </Txt>
      </View>
    </TabScreen>
  );
}
