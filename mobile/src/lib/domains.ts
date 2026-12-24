export type DomainId = 1 | 2 | 3 | 4;

/** Exam counts follow the CLF-C02 weights: 24%, 30%, 34% and 12% of 65 questions. */
export const DOMAINS: { id: DomainId; name: string; examCount: number }[] = [
  { id: 1, name: "Cloud Concepts", examCount: 16 },
  { id: 2, name: "Security and Compliance", examCount: 19 },
  { id: 3, name: "Cloud Technology and Services", examCount: 22 },
  { id: 4, name: "Billing, Pricing, and Support", examCount: 8 },
];

export const EXAM_TOTAL = DOMAINS.reduce((sum, d) => sum + d.examCount, 0);
export const EXAM_MINUTES = 90;
export const PASS_PERCENT = 70;
export const PRACTICE_COUNTS = [10, 20, 40, 65];

/** Where a question stands, judged by its most recent answer. */
export type Progress = "wrong" | "new" | "right";

export const PROGRESS: { id: Progress; name: string }[] = [
  { id: "wrong", name: "Wrong" },
  { id: "new", name: "Not attempted" },
  { id: "right", name: "Right" },
];

export function toProgress(value: unknown): Progress | null {
  return PROGRESS.find((p) => p.id === value)?.id ?? null;
}

export function domainName(id: number): string {
  return DOMAINS.find((d) => d.id === id)?.name ?? "Unknown";
}
