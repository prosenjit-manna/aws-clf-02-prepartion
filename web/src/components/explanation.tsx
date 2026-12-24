import { Fragment, type ReactNode } from "react";

/** Renders bold text, <url> links and bare links. Everything else stays plain text. */
function inline(text: string): ReactNode[] {
  return text
    .replace(/<br\s*\/?>/g, " ")
    .split(/(\*\*[^*]+\*\*|<https?:[^>\s]+>|https?:[^\s<>]+)/)
    .map((part, i) => {
      if (part.startsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
      if (/^<?https?:/.test(part)) {
        const url = part.replace(/^<|>$/g, "");
        return (
          <a key={i} href={url} target="_blank" rel="noreferrer" className="link break-all">
            {url}
          </a>
        );
      }
      return <Fragment key={i}>{part}</Fragment>;
    });
}

export function Explanation({ notes, explanation }: { notes: string[]; explanation: string }) {
  if (notes.length === 0 && !explanation) return null;
  return (
    <div className="space-y-2 text-[0.95rem] leading-relaxed">
      {notes.map((note) => (
        <p key={note} className="rounded-md bg-flag-soft px-3 py-2">
          {inline(note)}
        </p>
      ))}
      {explanation
        .split("\n")
        .filter((line) => line.trim())
        .map((line, i) => {
          const bullet = line.match(/^(\s*)[-*] (.*)$/);
          return bullet ? (
            <p key={i} className={`relative pl-4 ${bullet[1] ? "ml-4" : ""}`}>
              <span aria-hidden className="absolute left-0">
                •
              </span>
              {inline(bullet[2])}
            </p>
          ) : (
            <p key={i}>{inline(line)}</p>
          );
        })}
    </div>
  );
}
