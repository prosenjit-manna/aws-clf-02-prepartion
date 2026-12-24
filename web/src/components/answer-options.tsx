import type { Option } from "@/lib/exam";

/** Read-only options, marking the correct ones and any wrong choice in words as well as colour. */
export function AnswerOptions({
  options,
  correct,
  selected = "",
}: {
  options: Option[];
  correct: string;
  selected?: string;
}) {
  return (
    <ul className="space-y-2">
      {options.map(({ letter, text }) => {
        const right = correct.includes(letter);
        const chosen = selected.includes(letter);
        const label = right ? (chosen ? "Correct, your answer" : "Correct answer") : chosen ? "Your answer" : null;
        return (
          <li
            key={letter}
            className={`flex flex-wrap gap-x-3 rounded-md border px-3 py-2 ${
              right ? "border-good bg-good-soft" : chosen ? "border-bad bg-bad-soft" : "border-line"
            }`}
          >
            <span className="font-medium">{letter}</span>
            <span className="min-w-0 flex-1 basis-48 break-words">{text}</span>
            {label && (
              <span className={`text-sm font-medium ${right ? "text-good" : "text-bad"}`}>
                {right ? "✓" : "✗"} {label}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
