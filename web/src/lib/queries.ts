import "server-only";
import { getDb } from "./db.ts";
import type { Progress } from "./domains.ts";
import { PROGRESS_SQL, closeExpired, type Attempt, type DomainScore, type Mode, type Option } from "./exam.ts";

export type OpenAttempt = Attempt & { answered: number };

export function openAttempts(): OpenAttempt[] {
  closeExpired();
  return getDb()
    .prepare(
      `SELECT a.*, (SELECT COUNT(*) FROM attempt_questions WHERE attempt_id = a.id
         AND CASE a.mode WHEN 'exam' THEN selected <> '' ELSE is_correct IS NOT NULL END) AS answered
       FROM attempts a WHERE status = 'in_progress' ORDER BY started_at DESC`,
    )
    .all() as OpenAttempt[];
}

export type Submitted = Attempt & { submitted_at: number; score: number };

export function submissions(mode: Mode | null, limit = -1): Submitted[] {
  closeExpired();
  return getDb()
    .prepare(
      `SELECT * FROM attempts WHERE status = 'submitted' AND (@mode IS NULL OR mode = @mode)
       ORDER BY submitted_at DESC, id DESC LIMIT @limit`,
    )
    .all({ mode, limit }) as Submitted[];
}

export function domainAccuracy(mode: Mode): DomainScore[] {
  return getDb()
    .prepare(
      `SELECT q.domain, SUM(aq.is_correct) AS correct, COUNT(*) AS total
       FROM attempt_questions aq
       JOIN attempts a ON a.id = aq.attempt_id
       JOIN questions q ON q.id = aq.question_id
       WHERE a.status = 'submitted' AND a.mode = ? AND aq.is_correct IS NOT NULL
       GROUP BY q.domain ORDER BY q.domain`,
    )
    .all(mode) as DomainScore[];
}

export type BankQuestion = {
  id: number;
  number: number;
  domain: number;
  text: string;
  explanation: string;
  notes: string[];
  sources: string;
  progress: Progress;
  options: Option[];
  correct: string;
};

export const PAGE_SIZE = 20;

export function searchQuestions(search: string, domain: number | null, progress: Progress | null, page: number) {
  const db = getDb();
  const params = { domain, progress, like: `%${search.replace(/[\\%_]/g, "\\$&")}%` };
  const from = `questions q JOIN (${PROGRESS_SQL}) p ON p.question_id = q.id`;
  const where = `q.active = 1 AND (@progress IS NULL OR p.progress = @progress) AND (@domain IS NULL OR q.domain = @domain)
    AND (q.text LIKE @like ESCAPE '\\' OR EXISTS (
      SELECT 1 FROM options o WHERE o.question_id = q.id AND o.text LIKE @like ESCAPE '\\'))`;
  const total = db.prepare(`SELECT COUNT(*) FROM ${from} WHERE ${where}`).pluck().get(params) as number;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(Math.max(1, page), pages);
  const rows = db
    .prepare(`SELECT q.*, p.progress FROM ${from} WHERE ${where} ORDER BY q.number LIMIT @limit OFFSET @offset`)
    .all({ ...params, limit: PAGE_SIZE, offset: (current - 1) * PAGE_SIZE }) as (Omit<
    BankQuestion,
    "options" | "correct" | "notes"
  > & { notes: string })[];
  const optionsOf = db.prepare("SELECT letter, text, is_correct FROM options WHERE question_id = ? ORDER BY letter");
  const questions: BankQuestion[] = rows.map((row) => {
    const options = optionsOf.all(row.id) as (Option & { is_correct: number })[];
    return {
      ...row,
      notes: JSON.parse(row.notes),
      options,
      correct: options.filter((o) => o.is_correct).map((o) => o.letter).join(""),
    };
  });
  return { questions, total, pages, page: current };
}
