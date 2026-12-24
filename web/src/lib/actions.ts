"use server";

import { redirect } from "next/navigation";
import { PRACTICE_COUNTS, toProgress } from "./domains.ts";
import * as exam from "./exam.ts";
import type { ActionResult, Reveal } from "./exam.ts";

/** Turns expected problems into messages the page can show. */
function attempt<T extends object>(work: () => T): ActionResult<T> {
  try {
    return { ok: true, ...work() };
  } catch (error) {
    if (error instanceof exam.ExamError) {
      return { ok: false, error: error.message, closed: error instanceof exam.ClosedError };
    }
    throw error;
  }
}

export type StartState = { error: string } | null;

export async function startExam(): Promise<StartState> {
  const result = attempt(() => ({ id: exam.startExam() }));
  if (!result.ok) return { error: result.error };
  redirect(`/attempts/${result.id}`);
}

export async function startPractice(_previous: StartState, form: FormData): Promise<StartState> {
  const domain = Number(form.get("domain"));
  const count = Number(form.get("count"));
  if (![0, 1, 2, 3, 4].includes(domain) || !PRACTICE_COUNTS.includes(count)) {
    return { error: "Choose a domain and a number of questions." };
  }
  const result = attempt(() => ({ id: exam.startPractice(domain || null, count, toProgress(form.get("only"))) }));
  if (!result.ok) return { error: result.error };
  redirect(`/attempts/${result.id}`);
}

export async function saveAnswer(id: number, position: number, selected: string): Promise<ActionResult> {
  return attempt(() => {
    exam.saveAnswer(Number(id), Number(position), String(selected));
    return {};
  });
}

export async function checkAnswer(
  id: number,
  position: number,
  selected: string,
): Promise<ActionResult<{ reveal: Reveal }>> {
  return attempt(() => ({ reveal: exam.checkAnswer(Number(id), Number(position), String(selected)) }));
}

export async function setFlag(id: number, position: number, flagged: boolean): Promise<ActionResult> {
  return attempt(() => {
    exam.setFlag(Number(id), Number(position), flagged === true);
    return {};
  });
}

export async function submitAttempt(id: number): Promise<ActionResult> {
  return attempt(() => {
    exam.submitAttempt(Number(id));
    return {};
  });
}
