/** Reads the Markdown question bank. Used by the web seeder and by the mobile app's question build. */
import { createHash } from "node:crypto";
import { DOMAINS } from "../src/lib/domains.ts";

type Option = { letter: string; text: string; correct: boolean };
export type Question = {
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

export function parseFile(markdown: string): Question[] {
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
