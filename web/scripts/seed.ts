/**
 * Imports the question bank from Markdown into SQLite.
 *
 *   npm run seed                 uses ../docs/aws-clf-c02-questions-answers.md
 *   npm run seed -- <file.md>    uses another file in the same format
 *
 * Safe to re-run: questions are matched by content and attempts are never touched.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "../src/lib/db.ts";
import { DOMAINS } from "../src/lib/domains.ts";

type Option = { letter: string; text: string; correct: boolean };
type Question = {
  key: string;
  number: number;
  domain: number;
  text: string;
  options: Option[];
  notes: string[];
  explanation: string;
  sources: string;
};

const PICK_WORDS: Record<string, number> = { TWO: 2, THREE: 3 };
const decode = (s: string) => s.replaceAll("&lt;", "<").trim();

function parseQuestion(block: string, domain: number): Question {
  const heading = block.slice(0, block.indexOf("\n")).match(/^(\d+)\. (.+)$/);
  if (!heading) throw new Error(`Unreadable question heading: "${block.slice(0, 80)}"`);
  const number = Number(heading[1]);
  const fail = (why: string): never => {
    throw new Error(`Question ${number}: ${why}`);
  };

  const [question, details] = block.split("<details>");
  if (!details) return fail("the answer section is missing");

  const listed = [...question.matchAll(/^- ([A-H])\. (.+)$/gm)].map((m) => ({
    letter: m[1],
    text: m[2].trim(),
  }));
  if (listed.length < 2) fail("fewer than two options");
  listed.forEach((o, i) => {
    if (o.letter !== "ABCDEFGH"[i]) fail(`option ${o.letter} is out of order`);
  });

  const answer = details.match(/^\*\*Answer: (.+)\*\*$/m);
  if (!answer) return fail("the answer line is missing");
  const letters = [...answer[1].matchAll(/(?:^|; )([A-H])\. /g)].map((m) => m[1]);
  // The answer line repeats the option text, so it must rebuild exactly.
  const rebuilt = letters
    .map((l) => `${l}. ${listed.find((o) => o.letter === l)?.text.replace(/\.+$/, "")}`)
    .join("; ");
  if (rebuilt !== answer[1]) fail(`the answer does not match the options ("${answer[1]}")`);

  const pick = heading[2].match(/\bSelect (TWO|THREE)\b/);
  if (letters.length !== (pick ? PICK_WORDS[pick[1]] : 1)) {
    fail(`has ${letters.length} answers, which does not match the question text`);
  }

  const notes: string[] = [];
  const explanation: string[] = [];
  let sources = "";
  const rest = details.slice(details.indexOf(answer[0]) + answer[0].length).split("</details>")[0];
  for (const line of rest.split("\n")) {
    const source = line.match(/^_Sources: (.+)_$/);
    if (source) sources = source[1];
    else if (line.startsWith("> ")) notes.push(line.slice(2).trim());
    else explanation.push(line.trimEnd());
  }
  if (!sources) fail("the sources line is missing");

  const text = decode(heading[2]);
  const options = listed.map((o) => ({
    letter: o.letter,
    text: decode(o.text),
    correct: letters.includes(o.letter),
  }));
  const key = createHash("sha256")
    .update(JSON.stringify([text, options.map((o) => o.text)]))
    .digest("hex");
  return { key, number, domain, text, options, notes, explanation: explanation.join("\n").trim(), sources };
}

function parseFile(markdown: string): Question[] {
  const questions = markdown
    .split(/^## /m)
    .slice(1)
    .flatMap((section) => {
      const domain = section.match(/^Domain (\d): (.+)/);
      if (!domain) return []; // contents and appendices
      if (DOMAINS.find((d) => d.id === Number(domain[1]))?.name !== domain[2].trim()) {
        throw new Error(`Unknown domain heading: "${domain[0]}"`);
      }
      return section
        .split(/^### /m)
        .slice(1)
        .map((block) => parseQuestion(block, Number(domain[1])));
    });
  if (questions.length === 0) throw new Error("No questions found in the file");
  const seen = new Map<string, number>();
  for (const q of questions) {
    if (seen.has(q.key)) throw new Error(`Question ${q.number} repeats question ${seen.get(q.key)}`);
    seen.set(q.key, q.number);
  }
  return questions;
}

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
