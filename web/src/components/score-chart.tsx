"use client";

import { useState, type PointerEvent } from "react";
import { PASS_PERCENT } from "@/lib/domains";

export type ScorePoint = { id: number; percent: number; day: string; label: string };

const W = 720;
const H = 260;
const PAD = { top: 16, right: 48, bottom: 32, left: 44 };
const x = (i: number, n: number) => PAD.left + (n === 1 ? 0.5 : i / (n - 1)) * (W - PAD.left - PAD.right);
const y = (value: number) => PAD.top + (1 - value / 100) * (H - PAD.top - PAD.bottom);

/** Exam scores in the order they were submitted. The table below the chart carries the same values. */
export function ScoreChart({ points }: { points: ScorePoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const n = points.length;
  const last = points[n - 1];
  const shown = active === null ? null : points[active];

  function track(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * W;
    const step = n === 1 ? 0 : ((at - PAD.left) / (W - PAD.left - PAD.right)) * (n - 1);
    setActive(Math.min(n - 1, Math.max(0, Math.round(step))));
  }

  return (
    <div className="overflow-x-auto">
      <div className="relative min-w-[32rem]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Exam scores over time. ${n} exams, latest ${last.percent}%.`}
          className="block w-full text-[12px]"
          onPointerMove={track}
          onPointerDown={track}
          onPointerLeave={() => setActive(null)}
        >
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="stroke-line" />
              <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" className="fill-muted">
                {v}%
              </text>
            </g>
          ))}
          <line
            x1={PAD.left}
            x2={W - PAD.right}
            y1={y(PASS_PERCENT)}
            y2={y(PASS_PERCENT)}
            strokeWidth={1.5}
            strokeDasharray="6 4"
            className="stroke-muted"
          />
          <text x={PAD.left + 6} y={y(PASS_PERCENT) + 15} className="fill-muted">
            Pass mark {PASS_PERCENT}%
          </text>
          {shown && active !== null && (
            <line x1={x(active, n)} x2={x(active, n)} y1={PAD.top} y2={H - PAD.bottom} className="stroke-muted" />
          )}
          <polyline
            points={points.map((p, i) => `${x(i, n)},${y(p.percent)}`).join(" ")}
            fill="none"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            className="stroke-series"
          />
          {points.map((p, i) => (
            <circle key={p.id} cx={x(i, n)} cy={y(p.percent)} r={i === active ? 6 : 4} strokeWidth={2} className="fill-series stroke-card" />
          ))}
          <text x={x(n - 1, n) + 10} y={y(last.percent) + 4} className="fill-ink font-semibold">
            {last.percent}%
          </text>
          <text x={x(0, n)} y={H - 10} textAnchor={n === 1 ? "middle" : "start"} className="fill-muted">
            {points[0].day}
          </text>
          {n > 1 && (
            <text x={x(n - 1, n)} y={H - 10} textAnchor="end" className="fill-muted">
              {last.day}
            </text>
          )}
        </svg>
        {shown && active !== null && (
          <div
            className="card pointer-events-none absolute top-0 px-3 py-2 text-sm whitespace-nowrap shadow-sm"
            style={{
              left: `${(x(active, n) / W) * 100}%`,
              transform: active > (n - 1) / 2 ? "translateX(calc(-100% - 10px))" : "translateX(10px)",
            }}
          >
            <strong className="font-semibold">{shown.percent}%</strong> <span className="text-muted">{shown.label}</span>
          </div>
        )}
      </div>
    </div>
  );
}
