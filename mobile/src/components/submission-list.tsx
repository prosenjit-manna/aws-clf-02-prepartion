import { useRouter } from "expo-router";
import { Pressable } from "react-native";
import { domainName } from "@/lib/domains";
import { isPass, percent, type Attempt } from "@/lib/exam";
import { formatDateTime, formatDuration } from "@/lib/format";
import type { Submitted } from "@/lib/queries";
import { useColors } from "@/lib/theme";
import { Txt } from "./ui";

export function attemptName(attempt: Attempt): string {
  if (attempt.mode === "exam") return "Exam";
  return `Practice, ${attempt.domain ? domainName(attempt.domain) : "all domains"}`;
}

export function PassLabel({ correct, total }: { correct: number; total: number }) {
  const pass = isPass(correct, total);
  return (
    <Txt kind="strong" color={pass ? "good" : "bad"}>
      {pass ? "✓ Pass" : "✗ Fail"}
    </Txt>
  );
}

export function SubmissionRow({ item }: { item: Submitted }) {
  const router = useRouter();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens the result"
      onPress={() => router.push(`/attempts/${item.id}/result`)}
      style={({ pressed }) => ({
        padding: 16,
        gap: 2,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.card,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Txt kind="strong">{attemptName(item)}</Txt>
      <Txt>
        {percent(item.score, item.total)}% ({item.score} of {item.total})
        {item.mode === "exam" && (
          <>
            {"  "}
            <PassLabel correct={item.score} total={item.total} />
          </>
        )}
      </Txt>
      <Txt kind="small" color="muted">
        {formatDateTime(item.submitted_at)}, {formatDuration(item.submitted_at - item.started_at)} used
      </Txt>
    </Pressable>
  );
}
