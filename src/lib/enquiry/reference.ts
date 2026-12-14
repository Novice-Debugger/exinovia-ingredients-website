/** Year of `now` in the given timezone, e.g. "2026". */
export function referenceYear(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric" }).format(now);
}

/** Formats a reference such as EI-ENQ-2026-00001. */
export function formatReference(prefix: string, year: string, sequence: number): string {
  return `${prefix}-${year}-${String(sequence).padStart(5, "0")}`;
}
