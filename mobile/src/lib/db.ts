import { openDatabaseSync, type SQLiteDatabase } from "expo-sqlite";
import bank from "../../assets/questions.json";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  number INTEGER NOT NULL,
  domain INTEGER NOT NULL CHECK (domain BETWEEN 1 AND 4),
  text TEXT NOT NULL,
  explanation TEXT NOT NULL,
  notes TEXT NOT NULL,
  sources TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS questions_domain ON questions (active, domain);

CREATE TABLE IF NOT EXISTS options (
  question_id INTEGER NOT NULL REFERENCES questions (id),
  letter TEXT NOT NULL,
  text TEXT NOT NULL,
  is_correct INTEGER NOT NULL,
  PRIMARY KEY (question_id, letter)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mode TEXT NOT NULL CHECK (mode IN ('exam', 'practice')),
  domain INTEGER,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted')),
  started_at INTEGER NOT NULL,
  expires_at INTEGER,
  submitted_at INTEGER,
  score INTEGER,
  total INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS attempt_questions (
  attempt_id INTEGER NOT NULL REFERENCES attempts (id),
  position INTEGER NOT NULL,
  question_id INTEGER NOT NULL REFERENCES questions (id),
  selected TEXT NOT NULL DEFAULT '',
  flagged INTEGER NOT NULL DEFAULT 0,
  is_correct INTEGER,
  PRIMARY KEY (attempt_id, position),
  UNIQUE (attempt_id, question_id)
) WITHOUT ROWID;
`;

type Bank = {
  version: string;
  questions: {
    key: string;
    number: number;
    domain: number;
    text: string;
    options: { letter: string; text: string; correct: boolean }[];
    notes: string[];
    explanation: string;
    sources: string;
  }[];
};

/**
 * Imports the bundled questions when they differ from what the phone already has.
 * Questions are matched by content, and attempts are never touched.
 */
export function importQuestions(db: SQLiteDatabase, { version, questions }: Bank) {
  const current = db.getFirstSync<{ value: string }>("SELECT value FROM meta WHERE key = 'questions'");
  if (current?.value === version) return;

  db.withTransactionSync(() => {
    db.runSync("UPDATE questions SET active = 0");
    const question = db.prepareSync(
      `INSERT INTO questions (key, number, domain, text, explanation, notes, sources, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)
       ON CONFLICT (key) DO UPDATE SET number = excluded.number, domain = excluded.domain,
         explanation = excluded.explanation, notes = excluded.notes, sources = excluded.sources, active = 1
       RETURNING id`,
    );
    const option = db.prepareSync(
      `INSERT INTO options (question_id, letter, text, is_correct) VALUES (?, ?, ?, ?)
       ON CONFLICT (question_id, letter) DO UPDATE SET is_correct = excluded.is_correct`,
    );
    try {
      for (const q of questions) {
        const row = question
          .executeSync<{ id: number }>(
            q.key,
            q.number,
            q.domain,
            q.text,
            q.explanation,
            JSON.stringify(q.notes),
            q.sources,
          )
          .getFirstSync();
        if (!row) throw new Error(`Question ${q.number} was not saved`);
        for (const o of q.options) option.executeSync(row.id, o.letter, o.text, o.correct ? 1 : 0);
      }
    } finally {
      question.finalizeSync();
      option.finalizeSync();
    }
    db.runSync("INSERT OR REPLACE INTO meta (key, value) VALUES ('questions', ?)", version);
  });
}

let opened: SQLiteDatabase | undefined;

/** Opens the on-device database, creating and filling it on first use. */
export function getDb(): SQLiteDatabase {
  if (!opened) {
    const db = openDatabaseSync("exam.db");
    db.execSync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    db.execSync(SCHEMA);
    importQuestions(db, bank);
    opened = db;
  }
  return opened;
}
