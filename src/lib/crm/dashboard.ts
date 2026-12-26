import { fragment, sql, type Db } from "@/lib/admin/db";
import { addDays, CRM_TIME_ZONE, todayIso } from "./dates";
import type { EnquirySummary } from "./enquiries";

/** Figures for the dashboard. Periods are counted in India time. */

export const periods = [
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "quarter", label: "Quarter" },
] as const;
export type Period = (typeof periods)[number]["id"];

/** Where a period starts, as an India-time date: Monday, the 1st, or the quarter's first day. */
export function periodStart(period: Period, now = new Date()): string {
  const today = todayIso(now);
  const [y, m] = today.split("-").map(Number) as [number, number];
  if (period === "month") return `${today.slice(0, 7)}-01`;
  if (period === "quarter")
    return `${y}-${String(Math.floor((m - 1) / 3) * 3 + 1).padStart(2, "0")}-01`;
  const day = new Date(`${today}T00:00:00Z`).getUTCDay();
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((day + 6) % 7));
  return date.toISOString().slice(0, 10);
}

export interface Dashboard {
  pipeline: {
    potential: { count: number; buyers: number; suppliers: number; manufacturers: number };
    registered: number;
    sourcing: { count: number; followUpsDue: number };
    quotesIn: number;
    quoted: { count: number; poToConfirm: number; followUpsDue: number };
    /** Won and lost this month (India time). */
    won: number;
    lost: { count: number; topReason?: string };
  };
  work: { newRegistered: number; today: number; pending: number; overdue: number };
}

/**
 * The dashboard: the seven-stage pipeline (Potential New is the count of scanned emails waiting to
 * be registered), and today's work: new registered enquiries with no RFQ yet, and follow-ups due
 * today, due yesterday and not done (pending), or older (overdue). Deleted enquiries are left out.
 */
export async function getDashboard(db: Db, now = new Date()): Promise<Dashboard> {
  const today = todayIso(now);
  const yesterday = addDays(today, -1);
  const monthStart = `${periodStart("month", now)}T00:00:00+05:30`;
  const q = (query: ReturnType<typeof sql>) => db.query(query).then((rows) => rows[0] ?? {});
  const live = sql`e.deleted_at IS NULL`;
  const next = sql`least(e.buyer_follow_up_on, (SELECT min(es.follow_up_on) FROM enquiry_suppliers es
    WHERE es.enquiry_id = e.id AND es.follow_up_on IS NOT NULL AND es.status <> 'removed'))`;
  const [potential, stages, sourcingDue, quoted, closed, lostReason, work] = await Promise.all([
    q(sql`SELECT count(*)::int AS n,
        count(*) FILTER (WHERE coalesce(reading->>'senderKind', 'buyer') = 'buyer')::int AS buyers,
        count(*) FILTER (WHERE reading->>'senderKind' = 'supplier')::int AS suppliers,
        count(*) FILTER (WHERE reading->>'senderKind' = 'manufacturer')::int AS manufacturers
      FROM emails WHERE category = 'potential' AND handled_at IS NULL`),
    db.query(sql`SELECT e.status, count(*)::int AS n FROM enquiries e
      WHERE ${fragment(live)} AND e.status IN ('registered', 'sourcing', 'quotes_in', 'quoted')
      GROUP BY e.status`),
    q(sql`SELECT count(DISTINCT e.id)::int AS n FROM enquiries e JOIN enquiry_suppliers es ON es.enquiry_id = e.id
      WHERE ${fragment(live)} AND e.status = 'sourcing' AND es.follow_up_on <= ${today} AND es.status <> 'removed'`),
    q(sql`SELECT count(*) FILTER (WHERE 'po_received' = ANY (e.buyer_steps))::int AS po,
        count(*) FILTER (WHERE e.buyer_follow_up_on <= ${today})::int AS due
      FROM enquiries e WHERE ${fragment(live)} AND e.status = 'quoted'`),
    q(sql`SELECT count(*) FILTER (WHERE e.status = 'won')::int AS won,
        count(*) FILTER (WHERE e.status = 'lost')::int AS lost
      FROM enquiries e WHERE ${fragment(live)} AND e.status IN ('won', 'lost') AND e.closed_at >= ${monthStart}`),
    q(sql`SELECT r AS reason, count(*)::int AS n FROM enquiries e,
        unnest(string_to_array(nullif(e.lost_reason, ''), ', ')) AS r
      WHERE ${fragment(live)} AND e.status = 'lost' AND e.closed_at >= ${monthStart}
      GROUP BY r ORDER BY n DESC, r LIMIT 1`),
    q(sql`SELECT count(*) FILTER (WHERE e.status = 'registered')::int AS registered,
        count(*) FILTER (WHERE ${fragment(next)} = ${today})::int AS today,
        count(*) FILTER (WHERE ${fragment(next)} = ${yesterday})::int AS pending,
        count(*) FILTER (WHERE ${fragment(next)} < ${yesterday})::int AS overdue
      FROM enquiries e WHERE ${fragment(live)} AND e.status IN ('registered', 'sourcing', 'quotes_in', 'quoted')`),
  ]);
  const byStage = Object.fromEntries(stages.map((r) => [String(r.status), Number(r.n)]));
  return {
    pipeline: {
      potential: {
        count: Number(potential.n ?? 0),
        buyers: Number(potential.buyers ?? 0),
        suppliers: Number(potential.suppliers ?? 0),
        manufacturers: Number(potential.manufacturers ?? 0),
      },
      registered: byStage.registered ?? 0,
      sourcing: { count: byStage.sourcing ?? 0, followUpsDue: Number(sourcingDue.n ?? 0) },
      quotesIn: byStage.quotes_in ?? 0,
      quoted: {
        count: byStage.quoted ?? 0,
        poToConfirm: Number(quoted.po ?? 0),
        followUpsDue: Number(quoted.due ?? 0),
      },
      won: Number(closed.won ?? 0),
      lost: {
        count: Number(closed.lost ?? 0),
        topReason: (lostReason.reason as string | undefined) ?? undefined,
      },
    },
    work: {
      newRegistered: Number(work.registered ?? 0),
      today: Number(work.today ?? 0),
      pending: Number(work.pending ?? 0),
      overdue: Number(work.overdue ?? 0),
    },
  };
}

/** The next step for an open enquiry, in a few words. */
export function nextStep(
  e: EnquirySummary,
  today = todayIso(),
): { text: string; tone: "neutral" | "success" | "danger" } {
  const products = e.products.length;
  if (e.stage === "quoted") {
    if (e.buyerSteps.includes("po_received"))
      return { text: "PO received · confirm win", tone: "success" };
    if (e.buyerFollowUpOn && e.buyerFollowUpOn <= today)
      return { text: "Follow up with the buyer", tone: "danger" };
    return { text: "Waiting on the buyer", tone: "neutral" };
  }
  if (e.supplierFollowUpOn && e.supplierFollowUpOn <= today)
    return {
      text: `Follow up ${e.supplierFollowUpCount > 1 ? `${e.supplierFollowUpCount} suppliers` : (e.supplierFollowUpName ?? "a supplier")}`,
      tone: "danger",
    };
  if (e.stage === "quotes_in")
    return e.productsPriced >= products && products > 0
      ? { text: "Prices in · build the quote", tone: "neutral" }
      : {
          text: `${e.productsPriced} of ${products} products priced · quote or wait`,
          tone: "neutral",
        };
  if (e.stage === "registered") {
    if (products === 0) return { text: "Add the products asked for", tone: "neutral" };
    return { text: "Send requests for prices", tone: "neutral" };
  }
  if (e.productsPriced > 0 && e.productsPriced >= products)
    return {
      text: `${e.quotesIn} supplier quote${e.quotesIn === 1 ? "" : "s"} in · send price to buyer`,
      tone: "neutral",
    };
  if (e.suppliersAsked > 0)
    return {
      text: `${e.suppliersReplied} of ${e.suppliersAsked} suppliers replied`,
      tone: "neutral",
    };
  return { text: "Send requests for prices", tone: "neutral" };
}

export { CRM_TIME_ZONE };
