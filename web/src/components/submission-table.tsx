import Link from "next/link";
import { domainName } from "@/lib/domains";
import { isPass, percent } from "@/lib/exam";
import { formatDateTime, formatDuration } from "@/lib/format";
import type { Submitted } from "@/lib/queries";

export function PassLabel({ correct, total }: { correct: number; total: number }) {
  return isPass(correct, total) ? (
    <span className="font-medium text-good">✓ Pass</span>
  ) : (
    <span className="font-medium text-bad">✗ Fail</span>
  );
}

export function SubmissionTable({ items }: { items: Submitted[] }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left whitespace-nowrap">
        <thead className="border-b border-line text-sm text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Submitted</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Score</th>
            <th className="px-4 py-3 font-medium">Result</th>
            <th className="px-4 py-3 font-medium">Time used</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {items.map((a) => (
            <tr key={a.id} className="border-b border-line last:border-0">
              <td className="px-4 py-3">
                <Link href={`/attempts/${a.id}/result`} className="link">
                  {formatDateTime(a.submitted_at)}
                </Link>
              </td>
              <td className="px-4 py-3">
                {a.mode === "exam" ? "Exam" : `Practice, ${a.domain ? domainName(a.domain) : "all domains"}`}
              </td>
              <td className="px-4 py-3">
                {percent(a.score, a.total)}% <span className="text-muted">({a.score} of {a.total})</span>
              </td>
              <td className="px-4 py-3">
                {a.mode === "exam" ? <PassLabel correct={a.score} total={a.total} /> : <span className="text-muted">Not graded</span>}
              </td>
              <td className="px-4 py-3">{formatDuration(a.submitted_at - a.started_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
