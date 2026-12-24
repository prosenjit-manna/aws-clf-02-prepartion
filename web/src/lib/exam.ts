import "server-only";
import { randomInt } from "node:crypto";
import { getDb } from "./db.ts";
import { DOMAINS, EXAM_MINUTES, EXAM_TOTAL, PASS_PERCENT, type Progress } from "./domains.ts";

export type Mode = "exam" | "practice";

export type Attempt = {
  id: number;
  mode: Mode;
  domain: number | null;
  status: "in_progress" | "submitted";
  started_at: number;
  expires_at: number | null;
  submitted_at: number | null;
  score: number | null;
  total: number;
};

export type Option = { letter: string; text: string };
export type Reveal = { correct: string; explanation: string; notes: string[] };

/** A question as the browser may see it. `reveal` is set only once the answer may be shown. */
export type LiveQuestion = {
  position: number;
  domain: number;
  text: string;
  options: Option[];
  pick: number;
  selected: string;
  flagged: boolean;
  reveal: Reveal | null;
};

export type ReviewQuestion = LiveQuestion & {
  reveal: Reveal;
  isCorrect: boolean | null;
};

export type DomainScore = { domain: number; correct: number; total: number };

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string; closed?: boolean };

export class ExamError extends Error {}

export function percent(correct: number, total: number): number {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}

/** Compares exact counts, so 69.6% is not rounded up to a pass. */
export function isPass(correct: number, total: number): boolean {
  return total > 0 && correct * 100 >= PASS_PERCENT * total;
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * One row per question: its progress from the most recent answer.
 * A question left blank in an exam still counts as new.
 */
export const PROGRESS_SQL = `
  SELECT q.id AS question_id, CASE l.is_correct WHEN 0 THEN 'wrong' WHEN 1 THEN 'right' ELSE 'new' END AS progress
  FROM questions q LEFT JOIN (
    -- With MAX, SQLite takes is_correct from the same row as the newest attempt.
    SELECT question_id, is_correct, MAX(attempt_id) FROM attempt_questions
    WHERE is_correct IS NOT NULL AND selected <> '' GROUP BY question_id
  ) l ON l.question_id = q.id`;

export function questionProgress(domain: number | null): { id: number; progress: Progress }[] {
  return getDb()
    .prepare(
      `SELECT q.id, p.progress FROM questions q JOIN (${PROGRESS_SQL}) p ON p.question_id = q.id
       WHERE q.active = 1 AND (@domain IS NULL OR q.domain = @domain)`,
    )
    .all({ domain }) as { id: number; progress: Progress }[];
}

/**
 * Picks random questions, favouring ones last answered wrong or not attempted yet.
 * Wrong ones take up to half the places so new ones still come up. Questions last
 * answered right are used only when the other two groups run out.
 * With \`only\`, every question comes from that one group.
 */
function pickIds(count: number, domain: number | null, only: Progress | null = null): number[] {
  const all = questionProgress(domain).filter((q) => only === null || q.progress === only);
  const group = (progress: Progress) => shuffle(all.filter((q) => q.progress === progress).map((q) => q.id));
  const wrong = group("wrong");
  const half = Math.ceil(count / 2);
  const ranked = [...wrong.slice(0, half), ...group("new"), ...wrong.slice(half), ...group("right")];
  return shuffle(ranked.slice(0, count));
}

function createAttempt(mode: Mode, domain: number | null, ids: number[]): number {
  const db = getDb();
  const now = Date.now();
  return db.transaction(() => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO attempts (mode, domain, started_at, expires_at, total) VALUES (?, ?, ?, ?, ?)")
      .run(mode, domain, now, mode === "exam" ? now + EXAM_MINUTES * 60_000 : null, ids.length);
    const insert = db.prepare("INSERT INTO attempt_questions (attempt_id, position, question_id) VALUES (?, ?, ?)");
    ids.forEach((id, i) => insert.run(lastInsertRowid, i + 1, id));
    return Number(lastInsertRowid);
  })();
}

export function startExam(): number {
  const ids = shuffle(DOMAINS.flatMap((d) => pickIds(d.examCount, d.id)));
  if (ids.length !== EXAM_TOTAL) {
    throw new ExamError("There are not enough questions in the database. Run “npm run seed” first.");
  }
  return createAttempt("exam", null, ids);
}

export function startPractice(domain: number | null, count: number, only: Progress | null = null): number {
  const ids = pickIds(count, domain, only);
  if (ids.length === 0 && only !== null) {
    throw new ExamError(
      only === "wrong"
        ? "You have no wrong answers to practise here. Choose another domain or question type."
        : "You have attempted every question here. Choose another domain or question type.",
    );
  }
  if (ids.length === 0) throw new ExamError("There are no questions in the database. Run “npm run seed” first.");
  return createAttempt("practice", domain, ids);
}

/** Scores and closes an attempt. Practice counts only the questions that were answered. */
function finish(attempt: Attempt, submittedAt: number) {
  const db = getDb();
  if (attempt.mode === "exam") {
    db.prepare(
      `UPDATE attempt_questions SET is_correct = (selected = (
         SELECT group_concat(letter, '' ORDER BY letter) FROM options
         WHERE question_id = attempt_questions.question_id AND is_correct = 1))
       WHERE attempt_id = ?`,
    ).run(attempt.id);
  }
  db.prepare(
    `UPDATE attempts SET status = 'submitted', submitted_at = @at,
       score = (SELECT COUNT(*) FROM attempt_questions WHERE attempt_id = @id AND is_correct = 1),
       total = (SELECT COUNT(*) FROM attempt_questions WHERE attempt_id = @id AND is_correct IS NOT NULL)
     WHERE id = @id AND status = 'in_progress'`,
  ).run({ id: attempt.id, at: submittedAt });
}

/** Submits exams whose time ran out, dated at the moment the time ended. */
export function closeExpired() {
  const db = getDb();
  db.transaction(() => {
    const expired = db
      .prepare("SELECT * FROM attempts WHERE status = 'in_progress' AND expires_at <= ?")
      .all(Date.now()) as Attempt[];
    for (const attempt of expired) finish(attempt, attempt.expires_at!);
  }).immediate();
}

export function getAttempt(id: number): Attempt | undefined {
  closeExpired();
  return getDb().prepare("SELECT * FROM attempts WHERE id = ?").get(id) as Attempt | undefined;
}

function openAttempt(id: number): Attempt {
  const attempt = getAttempt(id);
  if (!attempt) throw new ExamError("This attempt does not exist.");
  if (attempt.status !== "in_progress") throw new ClosedError(attempt);
  return attempt;
}

export class ClosedError extends ExamError {
  constructor(attempt: Attempt) {
    super(attempt.mode === "exam" ? "This exam is already submitted." : "This session is already finished.");
  }
}

type Row = {
  position: number;
  question_id: number;
  selected: string;
  flagged: number;
  is_correct: number | null;
  domain: number;
  text: string;
  explanation: string;
  notes: string;
};
type OptionRow = { question_id: number; letter: string; text: string; is_correct: number };

function loadQuestions(attemptId: number) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT aq.position, aq.question_id, aq.selected, aq.flagged, aq.is_correct,
              q.domain, q.text, q.explanation, q.notes
       FROM attempt_questions aq JOIN questions q ON q.id = aq.question_id
       WHERE aq.attempt_id = ? ORDER BY aq.position`,
    )
    .all(attemptId) as Row[];
  const options = db
    .prepare(
      `SELECT o.* FROM options o JOIN attempt_questions aq ON aq.question_id = o.question_id
       WHERE aq.attempt_id = ? ORDER BY o.letter`,
    )
    .all(attemptId) as OptionRow[];
  const byQuestion = Map.groupBy(options, (o) => o.question_id);
  return rows.map((row) => {
    const own = byQuestion.get(row.question_id) ?? [];
    const correct = own.filter((o) => o.is_correct).map((o) => o.letter).join("");
    return {
      base: {
        position: row.position,
        domain: row.domain,
        text: row.text,
        options: own.map(({ letter, text }) => ({ letter, text })),
        pick: correct.length,
        selected: row.selected,
        flagged: row.flagged === 1,
      },
      isCorrect: row.is_correct === null ? null : row.is_correct === 1,
      reveal: { correct, explanation: row.explanation, notes: JSON.parse(row.notes) as string[] },
    };
  });
}

/** Questions for an attempt in progress. Answers are included only for practice questions already checked. */
export function liveQuestions(attempt: Attempt): LiveQuestion[] {
  return loadQuestions(attempt.id).map(({ base, isCorrect, reveal }) => ({
    ...base,
    reveal: attempt.mode === "practice" && isCorrect !== null ? reveal : null,
  }));
}

export function reviewQuestions(attempt: Attempt): ReviewQuestion[] {
  if (attempt.status !== "submitted") throw new ExamError("This attempt is not submitted yet.");
  return loadQuestions(attempt.id).map(({ base, isCorrect, reveal }) => ({ ...base, isCorrect, reveal }));
}

export function remainingMs(attempt: Attempt): number | null {
  return attempt.expires_at === null ? null : Math.max(0, attempt.expires_at - Date.now());
}

/** Sorts and checks the chosen letters against the question's real options. */
function cleanSelection(attemptId: number, position: number, selected: string) {
  const options = getDb()
    .prepare(
      `SELECT o.letter, o.is_correct FROM options o JOIN attempt_questions aq ON aq.question_id = o.question_id
       WHERE aq.attempt_id = ? AND aq.position = ? ORDER BY o.letter`,
    )
    .all(attemptId, position) as { letter: string; is_correct: number }[];
  const letters = [...new Set(selected)].sort();
  const correct = options.filter((o) => o.is_correct).map((o) => o.letter);
  if (options.length === 0 || letters.some((l) => !options.some((o) => o.letter === l))) {
    throw new ExamError("That answer is not one of the options.");
  }
  if (letters.length > correct.length) throw new ExamError(`Choose no more than ${correct.length}.`);
  return { selected: letters.join(""), correct: correct.join("") };
}

export function saveAnswer(attemptId: number, position: number, letters: string) {
  const attempt = openAttempt(attemptId);
  if (attempt.mode !== "exam") throw new ExamError("Practice answers are checked one at a time.");
  const { selected } = cleanSelection(attemptId, position, letters);
  getDb()
    .prepare("UPDATE attempt_questions SET selected = ? WHERE attempt_id = ? AND position = ?")
    .run(selected, attemptId, position);
}

/** Practice only: locks in an answer and returns the correct one. */
export function checkAnswer(attemptId: number, position: number, letters: string): Reveal {
  const attempt = openAttempt(attemptId);
  if (attempt.mode !== "practice") throw new ExamError("Answers are shown after the exam is submitted.");
  const { selected, correct } = cleanSelection(attemptId, position, letters);
  if (selected.length !== correct.length) throw new ExamError(`Choose ${correct.length} before checking.`);
  // The first answer counts; checking again returns the same result.
  getDb()
    .prepare(
      `UPDATE attempt_questions SET selected = ?, is_correct = ?
       WHERE attempt_id = ? AND position = ? AND is_correct IS NULL`,
    )
    .run(selected, selected === correct ? 1 : 0, attemptId, position);
  return loadQuestions(attemptId).find((q) => q.base.position === position)!.reveal;
}

export function setFlag(attemptId: number, position: number, flagged: boolean) {
  openAttempt(attemptId);
  getDb()
    .prepare("UPDATE attempt_questions SET flagged = ? WHERE attempt_id = ? AND position = ?")
    .run(flagged ? 1 : 0, attemptId, position);
}

export function submitAttempt(attemptId: number) {
  const attempt = openAttempt(attemptId);
  if (attempt.mode === "practice") {
    const answered = getDb()
      .prepare("SELECT COUNT(*) FROM attempt_questions WHERE attempt_id = ? AND is_correct IS NOT NULL")
      .pluck()
      .get(attemptId);
    if (!answered) throw new ExamError("Check at least one answer before finishing.");
  }
  getDb().transaction(() => finish(attempt, Date.now())).immediate();
}
