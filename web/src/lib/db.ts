import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const SCHEMA = `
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

// Kept on globalThis so hot reloads in development reuse one connection.
const store = globalThis as unknown as { examDb?: Database.Database };

/** Opens the database on first use. Set EXAM_DB to use a different file. */
export function getDb(): Database.Database {
  if (!store.examDb) {
    const file = process.env.EXAM_DB ?? path.join(process.cwd(), "data", "app.db");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const db = new Database(file);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    db.exec(SCHEMA);
    store.examDb = db;
  }
  return store.examDb;
}
