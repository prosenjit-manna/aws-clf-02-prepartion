"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/submissions", label: "Submissions" },
  { href: "/history", label: "History" },
  { href: "/questions", label: "Questions" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <header className="border-b border-line bg-card">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3"
      >
        <Link href="/" className="w-full py-1 font-semibold sm:mr-auto sm:w-auto">
          CLF-C02 practice
        </Link>
        {LINKS.map(({ href, label }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`py-1 ${active ? "font-medium underline decoration-2 underline-offset-8" : "text-muted hover:text-ink"}`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
