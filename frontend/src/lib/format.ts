export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export const METHOD_META: Record<string, { label: string; tone: "accent" | "accent2" | "ok" | "warn" | "muted" }> = {
  notes: { label: "Notes", tone: "accent2" },
  recurrence: { label: "Recurrence", tone: "accent2" },
  compute: { label: "Compute", tone: "accent" },
  check: { label: "Formula check", tone: "ok" },
  sequence: { label: "Sequence", tone: "muted" },
  answer: { label: "Answer", tone: "ok" },
};
