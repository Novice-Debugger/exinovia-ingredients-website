/** Year of `now` in the given timezone, e.g. "2026". */
export function referenceYear(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric" }).format(now);
}

/** Constant digit that starts every reference number, before the zero-padded sequence. */
export const referenceSeriesDigit = "1";

/** Minimum width of the sequence after the series digit (0001, 0002 …). */
export const referenceSequenceWidth = 4;

/**
 * Formats a reference such as EI-ENQ-2026-10001: prefix, year, then the series digit "1" and the
 * sequence zero-padded to four digits. Sequences beyond 9999 simply grow (EI-ENQ-2026-110000).
 */
export function formatReference(prefix: string, year: string, sequence: number): string {
  return `${prefix}-${year}-${referenceSeriesDigit}${String(sequence).padStart(referenceSequenceWidth, "0")}`;
}
