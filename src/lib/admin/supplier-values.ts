/**
 * Choices and lenient value parsing for the supplier database, shared by the forms and the
 * spreadsheet import. Internal admin data only.
 */

export const supplierTypes = [
  { id: "manufacturer", label: "Manufacturer" },
  { id: "supplier", label: "Supplier / trader" },
  { id: "distributor", label: "Distributor" },
  { id: "importer", label: "Importer" },
  { id: "other", label: "Other" },
] as const;
export type SupplierType = (typeof supplierTypes)[number]["id"];

export const supplierStatuses = [
  { id: "active", label: "Active" },
  { id: "paused", label: "Not using now" },
  { id: "blocked", label: "Do not use" },
] as const;
export type SupplierStatus = (typeof supplierStatuses)[number]["id"];

/** Certifications offered as tick boxes. Others typed in or imported are kept as written. */
export const certificationOptions = [
  "ISO 9001",
  "ISO 22000",
  "FSSC 22000",
  "HACCP",
  "GMP",
  "WHO-GMP",
  "FSSAI",
  "Organic",
  "Halal",
  "Kosher",
  "COA available",
  "FDA registered",
] as const;

export const currencies = ["INR", "USD", "EUR"] as const;
export const priceUnits = [
  { id: "kg", label: "per kg" },
  { id: "litre", label: "per litre" },
  { id: "g", label: "per g" },
  { id: "unit", label: "per unit" },
] as const;

export const labelOf = (list: readonly { id: string; label: string }[], id: string) =>
  list.find((item) => item.id === id)?.label ?? id;

/** Collapses whitespace; strips the apostrophe our CSV export adds before formula-like cells. */
export const clean = (value: unknown) =>
  String(value ?? "")
    .replace(/^'(?=[=+\-@])/, "")
    .replace(/\s+/g, " ")
    .trim();

/** Indian GSTIN: 2-digit state code, PAN, entity number, "Z", check character. */
export const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;
export const EMAIL_PATTERN = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

/** Splits a list of email addresses written with commas, semicolons, spaces or new lines. */
export const splitEmails = (value: string) =>
  value
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

const number = (value: string) => {
  const match = value.replace(/,/g, "").match(/\d+(?:\.\d+)?/g);
  return match ? match.map(Number) : [];
};

/** "₹1,200.50 / kg" → 1200.5. Empty or no number → undefined. */
export function parseAmount(value: unknown): number | undefined {
  const [n] = number(clean(value));
  return n === undefined ? undefined : n;
}

/** Minimum order in kg: "25 kg" → 25, "500 g" → 0.5, "1 MT" / "1 ton" → 1000. Plain numbers are kg. */
export function parseMoqKg(value: unknown): number | undefined {
  const text = clean(value).toLowerCase();
  const [n] = number(text);
  if (n === undefined) return undefined;
  if (/\b(mt|tons?|tonnes?)\b/.test(text)) return n * 1000;
  if (/\d\s*(g|gm|gms|grams?)\b/.test(text)) return n / 1000;
  return n;
}

/** Lead time in days: "10" → 10, "2 weeks" → 14, "1 month" → 30, "7-10 days" → 10 (the longer end). */
export function parseLeadDays(value: unknown): number | undefined {
  const text = clean(value).toLowerCase();
  const numbers = number(text);
  if (numbers.length === 0) return undefined;
  const n = Math.max(...numbers);
  const days = /week/.test(text) ? n * 7 : /month/.test(text) ? n * 30 : n;
  return Math.round(days);
}

/** Rating 1–5 ("4", "4/5", "4 stars"); anything else → undefined. */
export function parseRating(value: unknown): number | undefined {
  const [n] = number(clean(value));
  if (n === undefined) return undefined;
  const rounded = Math.round(n);
  return rounded >= 1 && rounded <= 5 ? rounded : undefined;
}

/** Maps a written certification to our standard label when it is one of ours ("iso 22000:2018" → "ISO 22000"). */
export function normaliseCertification(value: string): string {
  const text = clean(value);
  const key = text.toLowerCase().replace(/[^a-z0-9]/g, "");
  const found = certificationOptions.find((c) => {
    const k = c.toLowerCase().replace(/[^a-z0-9]/g, "");
    return key === k || (key.startsWith(k) && /^\d{4}$/.test(key.slice(k.length)));
  });
  if (found) return found;
  if (/^coa/.test(key)) return "COA available";
  if (/^whogmp/.test(key)) return "WHO-GMP";
  if (/^(npop|usda|organic)/.test(key)) return "Organic";
  return text;
}

export const splitList = (value: string) =>
  value
    .split(/[,;\n|/]+/)
    .map((v) => clean(v))
    .filter(Boolean);

/** Matches a written supplier type to one of ours ("Mfr", "Trader" …); unknown → undefined. */
export function parseSupplierType(value: unknown): SupplierType | undefined {
  const text = clean(value).toLowerCase();
  if (!text) return undefined;
  if (/manuf|mfr|mfg|producer|processor/.test(text)) return "manufacturer";
  if (/distrib|stockist/.test(text)) return "distributor";
  if (/import/.test(text)) return "importer";
  if (/supplier|trader|trading|dealer|vendor|wholesal/.test(text)) return "supplier";
  return "other";
}

export const formatMoney = (amount: number | undefined, currency: string, unit: string) =>
  amount === undefined
    ? ""
    : `${new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(amount)} ${labelOf(priceUnits, unit)}`;

export const formatKg = (kg: number | undefined) =>
  kg === undefined
    ? ""
    : kg >= 1000
      ? `${+(kg / 1000).toFixed(3)} t`
      : kg < 1
        ? `${+(kg * 1000).toFixed(0)} g`
        : `${+kg.toFixed(3)} kg`;
