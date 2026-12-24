import { View } from "react-native";
import { domainName } from "@/lib/domains";
import { percent, type DomainScore } from "@/lib/exam";
import { useColors } from "@/lib/theme";
import { Txt } from "./ui";

/** Percent correct per domain, with the counts written out above each bar. */
export function DomainBars({ scores }: { scores: DomainScore[] }) {
  const colors = useColors();
  return (
    <View style={{ gap: 16 }}>
      {scores.map(({ domain, correct, total }) => {
        const value = percent(correct, total);
        return (
          <View key={domain} accessible style={{ gap: 4 }}>
            <Txt>{domainName(domain)}</Txt>
            <Txt kind="small" color="muted">
              <Txt kind="strong">{value}%</Txt> ({correct} of {total})
            </Txt>
            <View style={{ height: 12, backgroundColor: colors.line, borderTopRightRadius: 4, borderBottomRightRadius: 4 }}>
              <View
                style={{
                  height: 12,
                  width: `${value}%`,
                  backgroundColor: colors.series,
                  borderTopRightRadius: 4,
                  borderBottomRightRadius: 4,
                }}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}
