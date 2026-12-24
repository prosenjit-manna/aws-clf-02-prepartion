import Link from "next/link";
import { connection } from "next/server";
import { StartExamForm, StartPracticeForm } from "@/components/start-forms";
import { SubmissionTable } from "@/components/submission-table";
import { DOMAINS, EXAM_MINUTES, EXAM_TOTAL, PASS_PERCENT, domainName } from "@/lib/domains";
import { questionProgress, remainingMs } from "@/lib/exam";
import { formatDateTime, formatDuration } from "@/lib/format";
import { openAttempts, submissions } from "@/lib/queries";

export default async function Home() {
  await connection();
  const progress = questionProgress(null);
  const available = progress.length;
  const wrong = progress.filter((q) => q.progress === "wrong").length;
  const unseen = progress.filter((q) => q.progress === "new").length;
  const open = openAttempts();
  const latest = submissions(null, 5);

  return (
    <div className="space-y-10">
      <h1 className="text-3xl font-semibold tracking-tight text-balance">AWS Cloud Practitioner practice</h1>

      {available > 0 && (
        <p>
          {wrong + unseen > 0 ? (
            <>
              New sessions favour questions you{" "}
              <Link href="/questions?progress=wrong" className="link">
                last got wrong ({wrong})
              </Link>{" "}
              or have{" "}
              <Link href="/questions?progress=new" className="link">
                not attempted ({unseen})
              </Link>
              .
            </>
          ) : (
            "Your latest answer to every question is right, so new sessions pick from all of them."
          )}
        </p>
      )}

      {available === 0 && (
        <p role="alert" className="rounded-md bg-flag-soft px-4 py-3">
          The database has no questions yet. Run <code>npm run seed</code> in the <code>web</code> folder, then reload
          this page.
        </p>
      )}

      {open.length > 0 && (
        <section aria-labelledby="open" className="space-y-3">
          <h2 id="open" className="text-xl font-semibold">
            In progress
          </h2>
          <ul className="card divide-y divide-line">
            {open.map((a) => {
              const left = remainingMs(a);
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
                  <div className="mr-auto">
                    <p className="font-medium">
                      {a.mode === "exam" ? "Exam" : `Practice, ${a.domain ? domainName(a.domain) : "all domains"}`}
                    </p>
                    <p className="text-sm text-muted">
                      Started {formatDateTime(a.started_at)}, {a.answered} of {a.total} answered
                      {left !== null && `, ${formatDuration(left)} left`}
                    </p>
                  </div>
                  <Link href={`/attempts/${a.id}`} className="btn">
                    Resume
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="exam" className="card space-y-4 p-6">
          <h2 id="exam" className="text-xl font-semibold">
            Exam
          </h2>
          <p>
            {EXAM_TOTAL} random questions in {EXAM_MINUTES} minutes. You see the answers after you submit. The clock
            keeps running if you close the page.
          </p>
          <ul className="text-sm text-muted">
            {DOMAINS.map((d) => (
              <li key={d.id} className="flex justify-between gap-4 py-0.5">
                <span>{d.name}</span>
                <span className="tabular-nums">{d.examCount}</span>
              </li>
            ))}
          </ul>
          <StartExamForm />
        </section>
        <section aria-labelledby="practice" className="card space-y-4 p-6">
          <h2 id="practice" className="text-xl font-semibold">
            Practice
          </h2>
          <p>No time limit. You see the answer, and an explanation if there is one, after each question.</p>
          <StartPracticeForm />
        </section>
      </div>

      <section aria-labelledby="latest" className="space-y-3">
        <h2 id="latest" className="text-xl font-semibold">
          Latest results
        </h2>
        {latest.length > 0 ? (
          <SubmissionTable items={latest} />
        ) : (
          <p className="text-muted">Your scores will show here once you submit an exam or finish a practice session.</p>
        )}
        <p className="text-sm text-muted">
          The pass mark here is {PASS_PERCENT}% correct. AWS uses a scaled score of 700 out of 1,000, so treat it as a
          guide.
        </p>
      </section>
    </div>
  );
}
