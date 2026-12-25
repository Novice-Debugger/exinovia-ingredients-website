/**
 * Quotation sums: line amounts, GST per rate, margins, and the quotation number. Prices are in
 * INR per unit, before GST. No Next.js imports, so it is unit tested.
 */

export interface QuoteLine {
  kind: "product" | "charge";
  description: string;
  details: string;
  quantity?: number;
  unit: string;
  /** Per unit, INR, before GST. */
  price?: number;
  gstPct: number;
}

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Quantity (default 1) × price (default 0), rounded to paise. */
export const lineAmount = (l: QuoteLine) => round2((l.quantity ?? 1) * (l.price ?? 0));

export function quotationTotals(lines: QuoteLine[]): {
  subtotal: number;
  gst: number;
  total: number;
  byRate: { rate: number; taxable: number; gst: number }[];
} {
  const rates = new Map<number, number>();
  let subtotal = 0;
  for (const line of lines) {
    const amount = lineAmount(line);
    subtotal += amount;
    const rate = Number.isFinite(line.gstPct) ? line.gstPct : 0;
    rates.set(rate, (rates.get(rate) ?? 0) + amount);
  }
  const byRate = [...rates.entries()]
    .sort(([a], [b]) => b - a)
    .map(([rate, taxable]) => ({
      rate,
      taxable: round2(taxable),
      gst: round2((taxable * rate) / 100),
    }));
  const gst = round2(byRate.reduce((sum, r) => sum + r.gst, 0));
  subtotal = round2(subtotal);
  return { subtotal, gst, total: round2(subtotal + gst), byRate };
}

/** Cost × (1 + margin / 100), rounded to 2 decimal places. */
export function priceFromMargin(cost: number, marginPct: number): number {
  return round2(cost * (1 + marginPct / 100));
}

/** The margin over cost as a percentage, to 1 decimal place; undefined without a cost. */
export function marginFromPrice(cost: number, price: number): number | undefined {
  if (!(cost > 0)) return undefined;
  return Math.round(((price - cost) / cost) * 1000) / 10;
}

/** Indian grouping, e.g. "₹ 12,34,567.50", or "INR 12,34,567.50" with symbol: false. */
export function formatInr(amount: number, opts: { symbol?: boolean } = {}): string {
  const negative = amount < 0;
  const [whole = "0", paise = "00"] = Math.abs(round2(amount)).toFixed(2).split(".");
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${last3}` : last3;
  const prefix = opts.symbol === false ? "INR " : "₹ ";
  return `${negative ? "-" : ""}${prefix}${grouped}.${paise}`;
}

/** EI-QT-0013, and EI-QT-0013-R1 for its first revision. */
export function quotationNumber(n: number, revision: number): string {
  const base = `EI-QT-${String(n).padStart(4, "0")}`;
  return revision > 0 ? `${base}-R${revision}` : base;
}
