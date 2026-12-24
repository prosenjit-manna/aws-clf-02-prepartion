import { useState } from "react";
import { View, type GestureResponderEvent } from "react-native";
import Svg, { Circle, Line, Polyline, Text as SvgText } from "react-native-svg";
import { PASS_PERCENT } from "@/lib/domains";
import { useColors } from "@/lib/theme";
import { Txt } from "./ui";

export type ScorePoint = { id: number; percent: number; day: string; label: string };

const HEIGHT = 220;
const PAD = { top: 12, right: 44, bottom: 28, left: 40 };

/** Exam scores in the order they were submitted. The list below the chart carries the same values. */
export function ScoreChart({ points }: { points: ScorePoint[] }) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const n = points.length;
  const last = points[n - 1];
  const plot = width - PAD.left - PAD.right;
  const x = (i: number) => PAD.left + (n === 1 ? 0.5 : i / (n - 1)) * plot;
  const y = (value: number) => PAD.top + (1 - value / 100) * (HEIGHT - PAD.top - PAD.bottom);
  const shown = active === null ? last : (points[active] ?? last);

  function track(event: GestureResponderEvent) {
    const step = n === 1 ? 0 : ((event.nativeEvent.locationX - PAD.left) / plot) * (n - 1);
    setActive(Math.min(n - 1, Math.max(0, Math.round(step))));
  }

  return (
    <View style={{ gap: 8 }}>
      <Txt kind="small" color="muted">
        <Txt kind="strong">{shown.percent}%</Txt> {shown.label}
        {active === null && n > 1 ? " (latest). Touch the chart to see others." : ""}
      </Txt>
      <View
        accessible
        accessibilityLabel={`Exam scores over time. ${n} exams, latest ${last.percent}%.`}
        style={{ height: HEIGHT }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={track}
        onResponderMove={track}
      >
        {width > 0 && (
          <Svg width={width} height={HEIGHT} pointerEvents="none">
            {[0, 25, 50, 75, 100].map((v) => (
              <Line key={v} x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke={colors.line} />
            ))}
            {[0, 25, 50, 75, 100].map((v) => (
              <SvgText key={v} x={PAD.left - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill={colors.muted}>
                {`${v}%`}
              </SvgText>
            ))}
            <Line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(PASS_PERCENT)}
              y2={y(PASS_PERCENT)}
              stroke={colors.muted}
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <SvgText x={PAD.left + 4} y={y(PASS_PERCENT) + 14} fontSize={11} fill={colors.muted}>
              {`Pass mark ${PASS_PERCENT}%`}
            </SvgText>
            {active !== null && active < n && (
              <Line x1={x(active)} x2={x(active)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke={colors.muted} />
            )}
            <Polyline
              points={points.map((p, i) => `${x(i)},${y(p.percent)}`).join(" ")}
              fill="none"
              stroke={colors.series}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {points.map((p, i) => (
              <Circle
                key={p.id}
                cx={x(i)}
                cy={y(p.percent)}
                r={i === active ? 6 : 4}
                fill={colors.series}
                stroke={colors.card}
                strokeWidth={2}
              />
            ))}
            <SvgText x={x(n - 1) + 9} y={y(last.percent) + 4} fontSize={12} fontWeight="600" fill={colors.ink}>
              {`${last.percent}%`}
            </SvgText>
            <SvgText x={x(0)} y={HEIGHT - 8} textAnchor={n === 1 ? "middle" : "start"} fontSize={11} fill={colors.muted}>
              {points[0].day}
            </SvgText>
            {n > 1 && (
              <SvgText x={x(n - 1)} y={HEIGHT - 8} textAnchor="end" fontSize={11} fill={colors.muted}>
                {last.day}
              </SvgText>
            )}
          </Svg>
        )}
      </View>
    </View>
  );
}
