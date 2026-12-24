import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { FilterLinks } from "@/components/filter-links";
import { SubmissionTable } from "@/components/submission-table";
import { submissions } from "@/lib/queries";

export const metadata: Metadata = { title: "Submissions" };

export default async function SubmissionsPage({ searchParams }: PageProps<"/submissions">) {
  await connection();
  const { mode: raw } = await searchParams;
  const mode = raw === "exam" || raw === "practice" ? raw : null;
  const items = submissions(mode);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Submissions</h1>
      <FilterLinks
        label="Filter by type"
        items={[
          { href: "/submissions", text: "All", active: mode === null },
          { href: "/submissions?mode=exam", text: "Exams", active: mode === "exam" },
          { href: "/submissions?mode=practice", text: "Practice", active: mode === "practice" },
        ]}
      />
      {items.length > 0 ? (
        <SubmissionTable items={items} />
      ) : (
        <p className="text-muted">
          Nothing submitted yet.{" "}
          <Link href="/" className="link">
            Start an exam or practice session
          </Link>
        </p>
      )}
    </div>
  );
}
