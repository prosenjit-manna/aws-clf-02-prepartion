"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnswerOptions } from "@/components/answer-options";
import { Explanation } from "@/components/explanation";
import { checkAnswer, saveAnswer, setFlag, submitAttempt } from "@/lib/actions";
import { domainName } from "@/lib/domains";
import type { ActionResult, LiveQuestion, Mode } from "@/lib/exam";

const UNREACHABLE = "Could not reach the app. Check that it is still running, then try again.";
const RETRY_MS = 10_000;
const PICK_WORD: Record<number, string> = { 2: "two", 3: "three" };

/** Counts down to a deadline fixed on arrival, so a sleeping tab catches up correctly. */
function Countdown({ remaining, onEnd }: { remaining: number; onEnd: () => void }) {
  const [left, setLeft] = useState(remaining);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    const deadline = Date.now() + remaining;
    let lastTry = 0;
    const tick = () => {
      const now = Date.now();
      setLeft(Math.max(0, deadline - now));
      if (now >= deadline && now - lastTry >= RETRY_MS) {
        lastTry = now;
        end.current();
      }
    };
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [remaining]);

  const seconds = Math.ceil(left / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const low = seconds <= 300;
  return (
    <p role="timer" className={`font-semibold tabular-nums ${low ? "text-bad" : ""}`}>
      {Math.floor(seconds / 60)}:{pad(seconds % 60)} left
    </p>
  );
}

export function AttemptRunner({
  id,
  mode,
  initialQuestions,
  initialRemaining,
}: {
  id: number;
  mode: Mode;
  initialQuestions: LiveQuestion[];
  initialRemaining: number | null;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [questions, setQuestions] = useState(initialQuestions);
  // What the server holds for each question, and the newest save sent for it.
  const saved = useRef(new Map(initialQuestions.map((q) => [q.position, { selected: q.selected, flagged: q.flagged }])));
  const newest = useRef(new Map<string, number>());
  const [remaining] = useState(initialRemaining);
  const [index, setIndex] = useState(() => {
    const next = initialQuestions.findIndex((q) => (mode === "exam" ? !q.selected : !q.reveal));
    return Math.max(0, next);
  });
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const question = questions[index];
  const isDone = (q: LiveQuestion) => (mode === "exam" ? q.selected !== "" : q.reveal !== null);
  const done = questions.filter(isDone).length;
  const blank = questions.length - done;
  const flagged = questions.filter((q) => q.flagged).length;

  function update(position: number, change: Partial<LiveQuestion>) {
    setQuestions((all) => all.map((q) => (q.position === position ? { ...q, ...change } : q)));
  }

  /** Runs a server action; returns null after showing the problem if it fails. */
  async function send<T extends object>(work: () => Promise<ActionResult<T>>) {
    try {
      const result = await work();
      if (result.ok) {
        setError(null);
        return result;
      }
      if (result.closed) router.replace(`/attempts/${id}/result`);
      else setError(result.error);
    } catch {
      setError(UNREACHABLE);
    }
    return null;
  }

  /** Shows a change at once and saves it. If the newest save fails, shows what the server really has. */
  async function store<K extends "selected" | "flagged">(
    position: number,
    field: K,
    value: LiveQuestion[K],
    work: () => Promise<ActionResult>,
  ) {
    const slot = `${field}-${position}`;
    const turn = (newest.current.get(slot) ?? 0) + 1;
    newest.current.set(slot, turn);
    update(position, { [field]: value });
    const onServer = saved.current.get(position)!;
    if (await send(work)) onServer[field] = value;
    else if (newest.current.get(slot) === turn) update(position, { [field]: onServer[field] });
  }

  function goTo(next: number) {
    setIndex(next);
    heading.current?.focus();
  }

  function choose(letter: string) {
    const { position, selected, pick } = question;
    const chosen = selected.includes(letter);
    if (pick > 1 && !chosen && selected.length >= pick) return;
    const next = pick === 1 ? letter : chosen ? selected.replace(letter, "") : [...selected, letter].sort().join("");
    if (next === selected) return;
    if (mode === "exam") void store(position, "selected", next, () => saveAnswer(id, position, next));
    else update(position, { selected: next });
  }

  function toggleFlag() {
    const { position, flagged: was } = question;
    void store(position, "flagged", !was, () => setFlag(id, position, !was));
  }

  async function check() {
    setChecking(true);
    const { position, selected } = question;
    const result = await send(() => checkAnswer(id, position, selected));
    if (result) update(position, { reveal: result.reveal });
    setChecking(false);
  }

  async function submit() {
    setSubmitting(true);
    if (await send(() => submitAttempt(id))) router.replace(`/attempts/${id}/result`);
    else {
      dialog.current?.close();
      setSubmitting(false);
    }
  }

  const locked = question.reveal !== null || submitting;
  const last = index === questions.length - 1;
  const correct = question.reveal?.correct === question.selected;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <p className="mr-auto font-medium">
          {mode === "exam" ? "Exam" : "Practice"}{" "}
          <span className="font-normal text-muted tabular-nums">
            {done} of {questions.length} answered
          </span>
        </p>
        {remaining !== null && <Countdown remaining={remaining} onEnd={submit} />}
        <button className="btn" onClick={() => dialog.current?.showModal()} disabled={submitting}>
          {submitting ? "Submitting…" : mode === "exam" ? "Submit exam" : "Finish practice"}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-bad-soft px-4 py-3">
          {error}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_17rem]">
        <section aria-labelledby="question" className="card space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <p>
              Question {index + 1} of {questions.length}
              {mode === "practice" && `, ${domainName(question.domain)}`}
            </p>
            <button
              onClick={toggleFlag}
              aria-pressed={question.flagged}
              className={`min-h-11 rounded-md px-3 ${question.flagged ? "bg-flag-soft font-medium text-flag" : "hover:text-ink"}`}
            >
              ⚑ {question.flagged ? "Flagged for review" : "Flag for review"}
            </button>
          </div>
          <h1
            id="question"
            ref={heading}
            tabIndex={-1}
            className="text-lg leading-relaxed font-medium break-words outline-none"
          >
            {question.text}
          </h1>

          {question.reveal ? (
            <AnswerOptions options={question.options} correct={question.reveal.correct} selected={question.selected} />
          ) : (
            <fieldset disabled={locked} className="space-y-2">
              <legend className="mb-2 text-sm text-muted">
                {question.pick === 1
                  ? "Choose one answer"
                  : `Choose ${PICK_WORD[question.pick] ?? question.pick} answers (${question.selected.length} chosen)`}
              </legend>
              {question.options.map(({ letter, text }) => {
                const chosen = question.selected.includes(letter);
                const full = question.pick > 1 && !chosen && question.selected.length >= question.pick;
                return (
                  <label
                    key={letter}
                    className={`flex min-h-11 gap-3 rounded-md border px-3 py-2.5 ${
                      chosen ? "border-accent bg-accent-soft" : "border-line"
                    } ${full ? "opacity-60" : "cursor-pointer hover:border-muted"}`}
                  >
                    <input
                      type={question.pick === 1 ? "radio" : "checkbox"}
                      name={`question-${question.position}`}
                      checked={chosen}
                      disabled={full}
                      onChange={() => choose(letter)}
                      className="mt-1 size-4 shrink-0 accent-accent"
                    />
                    <span className="font-medium">{letter}</span>
                    <span className="min-w-0 break-words">{text}</span>
                  </label>
                );
              })}
            </fieldset>
          )}

          {mode === "practice" && !question.reveal && (
            <button
              className="btn btn-primary"
              onClick={check}
              disabled={checking || question.selected.length !== question.pick}
            >
              {checking ? "Checking…" : "Check answer"}
            </button>
          )}
          <div aria-live="polite">
            {question.reveal && (
              <div className="space-y-3 border-t border-line pt-4">
                <p className={`font-semibold ${correct ? "text-good" : "text-bad"}`}>
                  {correct ? "✓ Correct" : `✗ Not correct. The answer is ${[...question.reveal.correct].join(", ")}.`}
                </p>
                <Explanation {...question.reveal} />
              </div>
            )}
          </div>

          <div className="flex justify-between gap-3 border-t border-line pt-5">
            <button className="btn" onClick={() => goTo(index - 1)} disabled={index === 0}>
              Previous
            </button>
            <button
              className={`btn ${mode === "exam" || question.reveal ? "btn-primary" : ""}`}
              onClick={() => (last ? dialog.current?.showModal() : goTo(index + 1))}
              disabled={submitting}
            >
              {last ? (mode === "exam" ? "Submit exam" : "Finish practice") : "Next"}
            </button>
          </div>
        </section>

        <nav aria-label="Question list" className="card space-y-3 p-4">
          <ol className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1.5">
            {questions.map((q, i) => (
              <li key={q.position}>
                <button
                  onClick={() => goTo(i)}
                  aria-current={i === index ? "step" : undefined}
                  aria-label={`Question ${i + 1}, ${isDone(q) ? "answered" : "not answered"}${q.flagged ? ", flagged" : ""}`}
                  className={`relative h-10 w-full rounded border text-sm tabular-nums ${
                    isDone(q) ? "border-accent bg-accent-soft font-medium" : "border-line"
                  } ${i === index ? "ring-2 ring-accent" : ""}`}
                >
                  {i + 1}
                  {q.flagged && (
                    <span aria-hidden className="absolute top-0 right-0.5 text-xs leading-none text-flag">
                      ⚑
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted">Shaded questions are answered. ⚑ marks flagged ones.</p>
        </nav>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="confirm"
        className="card m-auto w-[min(26rem,calc(100vw-2rem))] p-6 text-ink backdrop:bg-black/50"
      >
        <h2 id="confirm" className="text-xl font-semibold">
          {mode === "exam" ? "Submit this exam?" : "Finish this session?"}
        </h2>
        <p className="mt-3">
          {blank === 0
            ? "You answered every question."
            : mode === "exam"
              ? `${blank} of ${questions.length} questions have no answer and will count as wrong.`
              : `${blank} of ${questions.length} questions have no checked answer. They will not count.`}
          {flagged > 0 && ` ${flagged} flagged for review.`}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button className="btn" onClick={() => dialog.current?.close()} disabled={submitting}>
            Keep going
          </button>
          <button className="btn btn-primary" onClick={submit} disabled={submitting}>
            {submitting ? "Submitting…" : mode === "exam" ? "Submit exam" : "Finish practice"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
