// No 0/O or 1/I so references are easy to read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** Creates a human-friendly reference such as `EXQ-20261206-7KQ2`. */
export function createReference(
  prefix: string,
  now: Date,
  timeZone: string,
  random: () => number = Math.random,
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const date = `${get("year")}${get("month")}${get("day")}`;
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return `${prefix}-${date}-${suffix}`;
}
