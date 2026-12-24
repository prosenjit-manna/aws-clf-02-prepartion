import { View } from "react-native";
import { DomainBars } from "@/components/domain-bars";
import { ScoreChart } from "@/components/score-chart";
import { SubmissionRow } from "@/components/submission-list";
import { Card, TabScreen, Txt } from "@/components/ui";
import { isPass, percent } from "@/lib/exam";
import { formatDateTime, formatDay } from "@/lib/format";
import { domainAccuracy, submissions } from "@/lib/queries";
import { useFocusData } from "@/lib/use-focus-data";

const read = () => ({
  exams: submissions("exam"),
  examDomains: domainAccuracy("exam"),
  practiceDomains: domainAccuracy("practice"),
});

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View accessible style={{ minWidth: "40%", flexGrow: 1 }}>
      <Txt kind="small" color="muted">
        {label}
      </Txt>
      <Txt style={{ fontSize: 24, lineHeight: 30, fontWeight: "600" }}>{value}</Txt>
    </View>
  );
}

export default function History() {
  const { exams, examDomains, practiceDomains } = useFocusData(read);
  const scores = exams.map((e) => percent(e.score, e.total));

  return (
    <TabScreen title="History">
      <Txt kind="heading">Exams</Txt>
      {exams.length === 0 ? (
        <Txt color="muted">Your score trend shows here after your first exam.</Txt>
      ) : (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
            <Figure label="Taken" value={String(exams.length)} />
            <Figure label="Passed" value={String(exams.filter((e) => isPass(e.score, e.total)).length)} />
            <Figure label="Average score" value={`${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}%`} />
            <Figure label="Best score" value={`${Math.max(...scores)}%`} />
          </View>
          <Card>
            <Txt kind="strong">Score over time</Txt>
            <ScoreChart
              points={[...exams].reverse().map((e) => ({
                id: e.id,
                percent: percent(e.score, e.total),
                day: formatDay(e.submitted_at),
                label: formatDateTime(e.submitted_at),
              }))}
            />
          </Card>
          <Card>
            <Txt kind="strong">Accuracy by domain, all exams</Txt>
            <DomainBars scores={examDomains} />
          </Card>
          <View style={{ gap: 12 }}>
            {exams.map((item) => (
              <SubmissionRow key={item.id} item={item} />
            ))}
          </View>
        </>
      )}

      <Txt kind="heading">Practice</Txt>
      {practiceDomains.length === 0 ? (
        <Txt color="muted">Finish a practice session to see your accuracy by domain.</Txt>
      ) : (
        <Card>
          <Txt kind="strong">Accuracy by domain, all sessions</Txt>
          <DomainBars scores={practiceDomains} />
        </Card>
      )}
    </TabScreen>
  );
}
