/**
 * Imports the question bank from Markdown into SQLite.
 *
 *   npm run seed                 uses ../docs/aws-clf-c02-questions-answers.md
 *   npm run seed -- <file.md>    uses another file in the same format
 *
 * Safe to re-run: questions are matched by content and attempts are never touched.
 */
import fs from "node:fs";
import path from "node:path";
import { getDb } from "../src/lib/db.ts";
import { DOMAINS } from "../src/lib/domains.ts";
import { parseFile, type Question } from "./parse-questions.ts";

function save(questions: Question[]) {
  const db = getDb();
  const exists = db.prepare("SELECT 1 FROM questions WHERE key = ?");
  const upsertQuestion = db
    .prepare(
      `INSERT INTO questions (key, number, domain, text, explanation, notes, sources, active)
       VALUES (@key, @number, @domain, @text, @explanation, @notes, @sources, 1)
       ON CONFLICT (key) DO UPDATE SET number = excluded.number, domain = excluded.domain,
         explanation = excluded.explanation, notes = excluded.notes,
         sources = excluded.sources, active = 1
       RETURNING id`,
    )
    .pluck();
  const upsertOption = db.prepare(
    `INSERT INTO options (question_id, letter, text, is_correct) VALUES (?, ?, ?, ?)
     ON CONFLICT (question_id, letter) DO UPDATE SET is_correct = excluded.is_correct`,
  );

  return db
    .transaction(() => {
      const before = db.prepare("SELECT COUNT(*) FROM questions WHERE active = 1").pluck().get() as number;
      db.prepare("UPDATE questions SET active = 0").run();
      let added = 0;
      for (const q of questions) {
        if (!exists.get(q.key)) added++;
        const id = upsertQuestion.get({ ...q, options: undefined, notes: JSON.stringify(q.notes) });
        for (const o of q.options) upsertOption.run(id, o.letter, o.text, o.correct ? 1 : 0);
      }
      return { before, added };
    })
    .immediate();
}

try {
  const file = path.resolve(process.argv[2] ?? "../docs/aws-clf-c02-questions-answers.md");
  if (!fs.existsSync(file)) throw new Error(`Question file not found: ${file}`);
  const questions = parseFile(fs.readFileSync(file, "utf8"));
  const { before, added } = save(questions);
  console.log(`Imported ${questions.length} questions (${added} new, ${before} active before).`);
  for (const d of DOMAINS) {
    console.log(`  ${d.name}: ${questions.filter((q) => q.domain === d.id).length}`);
  }
} catch (error) {
  console.error(`Seeding stopped, nothing was changed.\n${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
