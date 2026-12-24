import { domainName } from "@/lib/domains";

/** Percent correct per domain, with the counts written out beside each bar. */
export function DomainBars({ scores }: { scores: { domain: number; correct: number; total: number }[] }) {
  return (
    <ul className="space-y-4">
      {scores.map(({ domain, correct, total }) => {
        const value = total === 0 ? 0 : Math.round((correct / total) * 100);
        return (
          <li key={domain}>
            <div className="mb-1 flex flex-wrap justify-between gap-x-4">
              <span>{domainName(domain)}</span>
              <span className="tabular-nums">
                <strong className="font-semibold">{value}%</strong>{" "}
                <span className="text-muted">
                  ({correct} of {total})
                </span>
              </span>
            </div>
            <div aria-hidden className="h-3 rounded-r bg-line/60">
              <div className="h-full rounded-r bg-series" style={{ width: `${value}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
