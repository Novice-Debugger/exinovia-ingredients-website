import { sql, type Db } from "@/lib/admin/db";
import { CRM_TIME_ZONE, todayIso } from "./dates";
import { listEnquiries, type EnquirySummary } from "./enquiries";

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

export interface FollowUpItem {
  reference: string;
  side: "buyer" | "supplier";
  who: string;
  /** How many suppliers share this date on the enquiry. */
  count: number;
  on: string;
  reason: string;
  product: string;
}

export interface SupplierReply {
  reference: string;
  supplierName: string;
  city: string;
  note: string;
  at: Date;
}

export interface Dashboard {
  newEnquiries: { total: number; website: number; other: number };
  waitingOnSuppliers: { suppliers: number; olderThan48h: number };
  quotesToSend: number;
  won: { count: number; closed: number };
  pipeline: {
    registered: number;
    sourcing: { count: number; waitingSuppliers: number; followUpsDue: number };
    quoted: { count: number; waitingBuyers: number; poToConfirm: number; followUpsDue: number };
    won: number;
    lost: { count: number; topReason?: string };
  };
  needsAction: EnquirySummary[];
  followUps: FollowUpItem[];
  replies: SupplierReply[];
}

export async function getDashboard(db: Db, period: Period, now = new Date()): Promise<Dashboard> {
  const today = todayIso(now);
  const since = periodStart(period, now);
  // Periods start at midnight India time.
  const sinceTs = `${since}T00:00:00+05:30`;
  const q = (query: ReturnType<typeof sql>) => db.query(query).then((rows) => rows[0] ?? {});

  const [
    created,
    waiting,
    toSend,
    closed,
    stageRows,
    sourcing,
    quoted,
    lostReason,
    followUps,
    replies,
  ] = await Promise.all([
    q(sql`SELECT count(*)::int AS total, count(*) FILTER (WHERE source = 'website')::int AS website
        FROM enquiries WHERE created_at >= ${sinceTs}`),
    q(sql`SELECT count(*)::int AS suppliers,
          count(*) FILTER (WHERE es.rfq_sent_at < now() - interval '48 hours')::int AS old
        FROM enquiry_suppliers es JOIN enquiries e ON e.id = es.enquiry_id
        WHERE es.status = 'asked' AND e.status IN ('registered', 'sourcing', 'quoted')`),
    q(sql`SELECT count(*)::int AS n FROM enquiries e
        WHERE e.status IN ('registered', 'sourcing') AND NOT ('quote_sent' = ANY (e.buyer_steps))
          AND EXISTS (SELECT 1 FROM enquiry_quotes q WHERE q.enquiry_id = e.id AND q.status = 'quoted')`),
    q(sql`SELECT count(*) FILTER (WHERE status = 'won')::int AS won, count(*)::int AS closed
        FROM enquiries WHERE status IN ('won', 'lost') AND closed_at >= ${sinceTs}`),
    db.query(sql`SELECT status, count(*)::int AS n FROM enquiries
        WHERE status IN ('registered', 'sourcing', 'quoted')
          OR (status IN ('won', 'lost') AND closed_at >= ${sinceTs})
        GROUP BY status`),
    q(sql`SELECT
          (SELECT count(*) FROM enquiry_suppliers es JOIN enquiries e ON e.id = es.enquiry_id
            WHERE e.status = 'sourcing' AND es.status = 'asked')::int AS waiting,
          (SELECT count(DISTINCT e.id) FROM enquiries e JOIN enquiry_suppliers es ON es.enquiry_id = e.id
            WHERE e.status = 'sourcing' AND es.follow_up_on <= ${today} AND es.status <> 'removed')::int
            + (SELECT count(*) FROM enquiries e WHERE e.status = 'sourcing' AND e.buyer_follow_up_on <= ${today}
              AND NOT EXISTS (SELECT 1 FROM enquiry_suppliers es WHERE es.enquiry_id = e.id
                AND es.follow_up_on <= ${today} AND es.status <> 'removed'))::int AS due`),
    q(sql`SELECT count(*) FILTER (WHERE NOT ('po_received' = ANY (buyer_steps)))::int AS waiting,
          count(*) FILTER (WHERE 'po_received' = ANY (buyer_steps))::int AS po,
          count(*) FILTER (WHERE buyer_follow_up_on <= ${today})::int AS due
        FROM enquiries WHERE status = 'quoted'`),
    q(sql`SELECT r AS reason, count(*)::int AS n FROM enquiries,
          unnest(string_to_array(nullif(lost_reason, ''), ', ')) AS r
        WHERE status = 'lost' AND closed_at >= ${sinceTs} GROUP BY r ORDER BY n DESC, r LIMIT 1`),
    db.query(sql`
        SELECT * FROM (
          SELECT e.reference, 'buyer' AS side, coalesce(nullif(e.contact->>'name', ''), e.contact->>'organisation', '') AS who,
            1 AS n, e.buyer_follow_up_on::text AS on_date, e.buyer_follow_up_reason AS reason, e.id AS enquiry_id
          FROM enquiries e WHERE e.buyer_follow_up_on IS NOT NULL AND e.status IN ('registered', 'sourcing', 'quoted')
          UNION ALL
          SELECT e.reference, 'supplier', min(s.name), count(*), es.follow_up_on::text, min(es.follow_up_reason), e.id
          FROM enquiry_suppliers es JOIN enquiries e ON e.id = es.enquiry_id JOIN suppliers s ON s.id = es.supplier_id
          WHERE es.follow_up_on IS NOT NULL AND es.status <> 'removed' AND e.status IN ('registered', 'sourcing', 'quoted')
          GROUP BY e.reference, e.id, es.follow_up_on
        ) f
        ORDER BY on_date, reference LIMIT 8`),
    db.query(sql`
        SELECT e.reference, s.name, s.city, v.note, v.created_at FROM enquiry_events v
        JOIN enquiries e ON e.id = v.enquiry_id JOIN suppliers s ON s.id = v.supplier_id
        WHERE v.type = 'quote' ORDER BY v.created_at DESC LIMIT 5`),
  ]);

  const productNames = followUps.length
    ? await db.query(sql`
        SELECT DISTINCT ON (enquiry_id) enquiry_id, name, quantity, unit,
          (SELECT count(*) FROM enquiry_products x WHERE x.enquiry_id = p.enquiry_id) AS n
        FROM enquiry_products p WHERE enquiry_id = ANY (${followUps.map((f) => Number(f.enquiry_id))}::bigint[])
        ORDER BY enquiry_id, position, id`)
    : [];
  const productOf = new Map(
    productNames.map((p) => [
      String(p.enquiry_id),
      `${String(p.name)}${p.quantity !== null && p.quantity !== undefined ? ` · ${Number(p.quantity)} ${String(p.unit)}` : ""}${Number(p.n) > 1 ? ` + ${Number(p.n) - 1} more` : ""}`,
    ]),
  );

  const byStage = Object.fromEntries(stageRows.map((r) => [String(r.status), Number(r.n)]));
  const open = await listEnquiries(db, { limit: 200 }, now);
  const needsAction = open.rows
    .filter((e) => e.stage === "registered" || e.stage === "sourcing" || e.stage === "quoted")
    .map((e) => ({ e, rank: actionRank(e, today) }))
    .sort((a, b) => a.rank - b.rank || b.e.createdAt.getTime() - a.e.createdAt.getTime())
    .slice(0, 6)
    .map((x) => x.e);

  return {
    newEnquiries: {
      total: Number(created.total ?? 0),
      website: Number(created.website ?? 0),
      other: Number(created.total ?? 0) - Number(created.website ?? 0),
    },
    waitingOnSuppliers: {
      suppliers: Number(waiting.suppliers ?? 0),
      olderThan48h: Number(waiting.old ?? 0),
    },
    quotesToSend: Number(toSend.n ?? 0),
    won: { count: Number(closed.won ?? 0), closed: Number(closed.closed ?? 0) },
    pipeline: {
      registered: byStage.registered ?? 0,
      sourcing: {
        count: byStage.sourcing ?? 0,
        waitingSuppliers: Number(sourcing.waiting ?? 0),
        followUpsDue: Number(sourcing.due ?? 0),
      },
      quoted: {
        count: byStage.quoted ?? 0,
        waitingBuyers: Number(quoted.waiting ?? 0),
        poToConfirm: Number(quoted.po ?? 0),
        followUpsDue: Number(quoted.due ?? 0),
      },
      won: byStage.won ?? 0,
      lost: {
        count: byStage.lost ?? 0,
        topReason: (lostReason.reason as string | undefined) ?? undefined,
      },
    },
    needsAction,
    followUps: followUps.map((f) => ({
      reference: String(f.reference),
      side: f.side === "supplier" ? "supplier" : "buyer",
      who: String(f.who ?? ""),
      count: Number(f.n ?? 1),
      on: String(f.on_date),
      reason: String(f.reason ?? ""),
      product: productOf.get(String(f.enquiry_id)) ?? "",
    })),
    replies: replies.map((r) => ({
      reference: String(r.reference),
      supplierName: String(r.name),
      city: String(r.city ?? ""),
      note: String(r.note ?? ""),
      at: new Date(r.created_at as string),
    })),
  };
}

/** Lower comes first: follow-ups due, orders to confirm, prices to send, then new enquiries. */
function actionRank(e: EnquirySummary, today: string) {
  const due =
    (e.buyerFollowUpOn && e.buyerFollowUpOn <= today) ||
    (e.supplierFollowUpOn && e.supplierFollowUpOn <= today);
  if (due) return 0;
  if (e.stage === "quoted" && e.buyerSteps.includes("po_received")) return 1;
  if (e.stage !== "quoted" && e.quotesIn > 0) return 2;
  if (e.stage === "registered") return 3;
  if (e.stage === "sourcing") return 4;
  return 5;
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
