"use client";

import { useActionState } from "react";
import { startExam, startPractice } from "@/lib/actions";
import { DOMAINS, PRACTICE_COUNTS } from "@/lib/domains";

function Problem({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="text-bad">
      {message}
    </p>
  ) : null;
}

export function StartExamForm() {
  const [state, action, pending] = useActionState(startExam, null);
  return (
    <form action={action} className="space-y-3">
      <button className="btn btn-primary w-full sm:w-auto" disabled={pending}>
        {pending ? "Starting…" : "Start exam"}
      </button>
      <Problem message={state?.error} />
    </form>
  );
}

export function StartPracticeForm() {
  const [state, action, pending] = useActionState(startPractice, null);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <label className="space-y-1">
          <span className="text-sm text-muted">Domain</span>
          <select name="domain" className="field">
            <option value="0">All domains</option>
            {DOMAINS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-sm text-muted">Questions</span>
          <select name="count" className="field">
            {PRACTICE_COUNTS.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-sm text-muted">Question type</span>
        <select name="only" className="field">
          <option value="">Mixed, wrong and not attempted first</option>
          <option value="wrong">Only ones I got wrong</option>
          <option value="new">Only not attempted</option>
        </select>
      </label>
      <button className="btn w-full sm:w-auto" disabled={pending}>
        {pending ? "Starting…" : "Start practice"}
      </button>
      <Problem message={state?.error} />
    </form>
  );
}
