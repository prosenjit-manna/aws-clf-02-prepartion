import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p>This page or attempt does not exist.</p>
      <Link href="/" className="btn">
        Go to the start page
      </Link>
    </div>
  );
}
