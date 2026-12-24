/**
 * Builds assets/questions.json from the Markdown question bank.
 *
 *   npm run questions
 *
 * The app imports the file on its next start when the content has changed.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import { parseFile } from "../../web/scripts/parse-questions.ts";

const source = new URL("../../docs/aws-clf-c02-questions-answers.md", import.meta.url);
const target = new URL("../assets/questions.json", import.meta.url);

try {
  const questions = parseFile(fs.readFileSync(source, "utf8"));
  const version = createHash("sha256").update(JSON.stringify(questions)).digest("hex").slice(0, 16);
  fs.writeFileSync(target, JSON.stringify({ version, questions }));
  console.log(`Wrote ${questions.length} questions (version ${version}).`);
} catch (error) {
  console.error(`Nothing was written.\n${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
