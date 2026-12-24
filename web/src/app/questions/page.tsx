import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { connection } from "next/server";
import { AnswerOptions } from "@/components/answer-options";
import { Explanation } from "@/components/explanation";
import { DOMAINS, PROGRESS, domainName, toProgress } from "@/lib/domains";
import { searchQuestions } from "@/lib/queries";

export const metadata: Metadata = { title: "Questions" };

const text = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");

export default async function QuestionsPage({ searchParams }: PageProps<"/questions">) {
  await connection();
  const params = await searchParams;
  const search = text(params.q).trim();
  const domain = DOMAINS.find((d) => String(d.id) === text(params.domain))?.id ?? null;
  const progress = toProgress(params.progress);
  const { questions, total, pages, page } = searchQuestions(
    search,
    domain,
    progress,
    Math.floor(Number(text(params.page))) || 1,
  );

  const pageLink = (to: number) => {
    const query = new URLSearchParams();
    if (search) query.set("q", search);
    if (domain) query.set("domain", String(domain));
    if (progress) query.set("progress", progress);
    query.set("page", String(to));
    return `/questions?${query}`;
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Questions</h1>
      <Form
        key={`${search}|${domain}|${progress}`}
        action="/questions"
        className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_17rem_11rem_auto]"
      >
        <label className="space-y-1">
          <span className="text-sm text-muted">Search questions and options</span>
          <input type="search" name="q" defaultValue={search} className="field" />
        </label>
        <label className="space-y-1">
          <span className="text-sm text-muted">Domain</span>
          <select name="domain" defaultValue={domain ?? ""} className="field">
            <option value="">All domains</option>
            {DOMAINS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-sm text-muted">Your answer</span>
          <select name="progress" defaultValue={progress ?? ""} className="field">
            <option value="">Any</option>
            {PROGRESS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-primary">Search</button>
      </Form>

      <p className="text-muted" role="status">
        {total === 0
          ? "No questions match. Try a shorter search or change the filters."
          : `${total} ${total === 1 ? "question" : "questions"}, page ${page} of ${pages}`}
      </p>

      <ol className="space-y-4">
        {questions.map((q) => (
          <li key={q.id} className="card space-y-3 p-5">
            <p className="flex flex-wrap gap-x-4 text-sm text-muted">
              <span>
                No. {q.number}, {domainName(q.domain)}
              </span>
              {q.progress === "wrong" && <span className="font-medium text-bad">✗ Last answer wrong</span>}
              {q.progress === "right" && <span className="font-medium text-good">✓ Last answer right</span>}
              {q.progress === "new" && <span>Not attempted</span>}
            </p>
            <h2 className="leading-relaxed font-medium break-words">{q.text}</h2>
            <ul className="space-y-1">
              {q.options.map((o) => (
                <li key={o.letter} className="flex gap-3">
                  <span className="font-medium">{o.letter}</span>
                  <span className="min-w-0 break-words">{o.text}</span>
                </li>
              ))}
            </ul>
            <details>
              <summary className="w-fit py-2 font-medium text-accent">Show answer</summary>
              <div className="space-y-3 pt-2">
                <AnswerOptions options={q.options.filter((o) => q.correct.includes(o.letter))} correct={q.correct} />
                <Explanation notes={q.notes} explanation={q.explanation} />
                <p className="text-sm text-muted">Source: {q.sources}</p>
              </div>
            </details>
          </li>
        ))}
      </ol>

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-4">
          {page > 1 ? (
            <Link href={pageLink(page - 1)} className="btn">
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted tabular-nums">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={pageLink(page + 1)} className="btn">
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
