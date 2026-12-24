import Link from "next/link";

export function FilterLinks({
  label,
  items,
}: {
  label: string;
  items: { href: string; text: string; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {items.map(({ href, text, active }) => (
        <Link
          key={href}
          href={href}
          scroll={false}
          aria-current={active ? "true" : undefined}
          className={`btn ${active ? "border-accent bg-accent-soft" : ""}`}
        >
          {text}
        </Link>
      ))}
    </nav>
  );
}
