import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { AnswerOptions } from "@/components/answer-options";
import { DomainBars } from "@/components/domain-bars";
import { Explanation } from "@/components/explanation";
import { FilterLinks } from "@/components/filter-links";
import { PassLabel } from "@/components/submission-table";
import { DOMAINS, PASS_PERCENT, domainName } from "@/lib/domains";
import { getAttempt, percent, reviewQuestions, type ReviewQuestion } from "@/lib/exam";
import { formatDateTime, formatDuration } from "@/lib/format";

export const metadata: Metadata = { title: "Result" };

const FILTERS: Record<string, { label: string; empty: string; keep: (q: ReviewQuestion) => boolean }> = {
  all: { label: "All", empty: "No questions.", keep: () => true },
  wrong: { label: "Wrong", empty: "No wrong answers.", keep: (q) => q.isCorrect === false && q.selected !== "" },
  blank: {
    label: "Not attempted",
    empty: "You attempted every question.",
    keep: (q) => q.isCorrect === null || q.selected === "",
  },
  flagged: { label: "Flagged", empty: "You did not flag any questions.", keep: (q) => q.flagged },
};

export default async function ResultPage({ params, searchParams }: PageProps<"/attempts/[id]/result">) {
  await connection();
  const { id } = await params;
  const { show } = await searchParams;
  const attempt = /^\d+$/.test(id) ? getAttempt(Number(id)) : undefined;
  if (!attempt) notFound();
  if (attempt.status !== "submitted") redirect(`/attempts/${attempt.id}`);

  const questions = reviewQuestions(attempt);
  const filter = typeof show === "string" && Object.hasOwn(FILTERS, show) ? show : "all";
  const shown = questions.filter(FILTERS[filter].keep);
  const score = attempt.score ?? 0;
  const submittedAt = attempt.submitted_at ?? attempt.started_at;
  const isExam = attempt.mode === "exam";
  const ranOut = attempt.expires_at !== null && submittedAt >= attempt.expires_at;
  const scores = DOMAINS.map(({ id: domain }) => {
    const counted = questions.filter((q) => q.domain === domain && q.isCorrect !== null);
    return { domain, correct: counted.filter((q) => q.isCorrect).length, total: counted.length };
  }).filter((s) => s.total > 0);

  return (
    <div className="space-y-10">
      <div className="grid gap-6 md:grid-cols-2">
        <section className="card p-6">
          <h1 className="text-xl font-semibold">{isExam ? "Exam result" : "Practice result"}</h1>
          <p className="mt-4 text-6xl font-semibold tracking-tight tabular-nums">{percent(score, attempt.total)}%</p>
          <p className="mt-2 text-lg">
            {score} of {attempt.total} correct
            {isExam && (
              <>
                {" "}
                <PassLabel correct={score} total={attempt.total} />
              </>
            )}
          </p>
          <p className="mt-4 text-sm text-muted">
            {formatDateTime(submittedAt)}, {formatDuration(submittedAt - attempt.started_at)} used
            {ranOut && ". Time ran out, so the exam was submitted for you"}
            {isExam && `. Pass mark ${PASS_PERCENT}%`}.
          </p>
          <Link href="/" className="btn mt-6">
            Start another
          </Link>
        </section>
        <section className="card p-6">
          <h2 className="mb-4 text-xl font-semibold">Score by domain</h2>
          <DomainBars scores={scores} />
        </section>
      </div>

      <section aria-labelledby="review" className="space-y-4">
        <h2 id="review" className="text-xl font-semibold">
          Review
        </h2>
        <FilterLinks
          label="Filter questions"
          items={Object.entries(FILTERS).map(([key, f]) => ({
            href: key === "all" ? `/attempts/${attempt.id}/result` : `/attempts/${attempt.id}/result?show=${key}`,
            text: `${f.label} (${questions.filter(f.keep).length})`,
            active: key === filter,
          }))}
        />
        {shown.length === 0 && <p className="text-muted">{FILTERS[filter].empty}</p>}
        <ol className="space-y-4">
          {shown.map((q) => (
            <li key={q.position} className="card space-y-4 p-5 sm:p-6">
              <p className="flex flex-wrap gap-x-4 text-sm text-muted">
                <span>
                  Question {q.position}, {domainName(q.domain)}
                </span>
                {q.isCorrect ? (
                  <span className="font-medium text-good">✓ Correct</span>
                ) : q.isCorrect === false ? (
                  <span className="font-medium text-bad">✗ {q.selected ? "Wrong" : "Not attempted"}</span>
                ) : (
                  <span>Not attempted, not counted</span>
                )}
                {q.flagged && <span className="text-flag">⚑ Flagged</span>}
              </p>
              <h3 className="leading-relaxed font-medium break-words">{q.text}</h3>
              <AnswerOptions options={q.options} correct={q.reveal.correct} selected={q.selected} />
              <Explanation {...q.reveal} />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
