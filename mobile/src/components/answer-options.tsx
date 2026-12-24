import { View } from "react-native";
import type { Option } from "@/lib/exam";
import { useColors } from "@/lib/theme";
import { Txt } from "./ui";

/** Read-only options, marking the correct ones and any wrong choice in words as well as colour. */
export function AnswerOptions({
  options,
  correct,
  selected = "",
}: {
  options: Option[];
  correct: string;
  selected?: string;
}) {
  const colors = useColors();
  return (
    <View style={{ gap: 8 }}>
      {options.map(({ letter, text }) => {
        const right = correct.includes(letter);
        const chosen = selected.includes(letter);
        const label = right ? (chosen ? "✓ Correct, your answer" : "✓ Correct answer") : chosen ? "✗ Your answer" : null;
        return (
          <View
            key={letter}
            accessible
            style={{
              flexDirection: "row",
              gap: 12,
              padding: 12,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: right ? colors.good : chosen ? colors.bad : colors.line,
              backgroundColor: right ? colors.goodSoft : chosen ? colors.badSoft : colors.card,
            }}
          >
            <Txt kind="strong">{letter}</Txt>
            <View style={{ flex: 1 }}>
              <Txt>{text}</Txt>
              {label && (
                <Txt kind="small" color={right ? "good" : "bad"} style={{ fontWeight: "600" }}>
                  {label}
                </Txt>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}
