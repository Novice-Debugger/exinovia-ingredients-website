/** Dates in India time. Follow-ups are calendar days, stored as YYYY-MM-DD. */

export const CRM_TIME_ZONE = "Asia/Kolkata";

/** Today's date in India, e.g. "2026-12-25". */
export function todayIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CRM_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** A YYYY-MM-DD date plus a number of calendar days. */
export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export const isIsoDate = (value: unknown): value is string =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

/** "25 Dec" (this year) or "25 Dec 2025". */
export function shortDate(iso: string, now = new Date()): string {
  const date = new Date(`${iso}T00:00:00Z`);
  const sameYear = iso.slice(0, 4) === todayIso(now).slice(0, 4);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(date);
}

/** How a follow-up date reads next to today: "Overdue · 23 Dec", "Today", "27 Dec". */
export function followUpLabel(iso: string, now = new Date()) {
  const today = todayIso(now);
  if (iso < today) return { text: `Overdue · ${shortDate(iso, now)}`, tone: "danger" as const };
  if (iso === today) return { text: "Today", tone: "warning" as const };
  return { text: shortDate(iso, now), tone: "neutral" as const };
}

/** A moment as "24 Dec, 10:12" in India time (with the year when it is not this year). */
export function dateTime(date: Date, now = new Date()): string {
  const sameYear = todayIso(date).slice(0, 4) === todayIso(now).slice(0, 4);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: CRM_TIME_ZONE,
    day: "2-digit",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}
