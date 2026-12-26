import { fragment, sql, type Db, type Query } from "@/lib/admin/db";
import { addDays, todayIso } from "./dates";

/**
 * Reports for running and reviewing the business: what came in, what was won and lost and why,
 * how quickly the team and suppliers respond, which suppliers, ingredients, buyers and referral
 * partners matter most, and how each team member is doing. Periods are India-time dates, both
 * ends included. Deleted enquiries are left out.
 */

export interface Period {
  from: string;
  to: string;
}

export const periodChoices = [
  { id: "month", label: "This month" },
  { id: "last-month", label: "Last month" },
  { id: "quarter", label: "This quarter" },
  { id: "fy", label: "This financial year" },
  { id: "custom", label: "Custom" },
] as const;
export type PeriodChoice = (typeof periodChoices)[number]["id"];

/** The dates of a period choice, in India time. The financial year runs April to March. */
export function periodDates(choice: PeriodChoice, now = new Date()): Period {
  const today = todayIso(now);
  const [y, m] = today.split("-").map(Number) as [number, number];
  const pad = (n: number) => String(n).padStart(2, "0");
  if (choice === "last-month") {
    const first = m === 1 ? `${y - 1}-12-01` : `${y}-${pad(m - 1)}-01`;
    return { from: first, to: addDays(`${today.slice(0, 7)}-01`, -1) };
  }
  if (choice === "quarter")
    return { from: `${y}-${pad(Math.floor((m - 1) / 3) * 3 + 1)}-01`, to: today };
  if (choice === "fy") return { from: m >= 4 ? `${y}-04-01` : `${y - 1}-04-01`, to: today };
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

/** The period from the page or export query: a choice, or custom from/to dates. */
export function reportPeriod(params: Record<string, string | string[] | undefined>): {
  choice: PeriodChoice;
  period: Period;
} {
  const pick = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const choice = periodChoices.find((c) => c.id === pick(params.period))?.id ?? "month";
  const from = pick(params.from);
  const to = pick(params.to);
  if (choice === "custom" && from && to && isoDate.test(from) && isoDate.test(to)) {
    return { choice, period: from <= to ? { from, to } : { from: to, to: from } };
  }
  const fallback = choice === "custom" ? "month" : choice;
  return { choice: fallback, period: periodDates(fallback) };
}

const start = (p: Period) => `${p.from}T00:00:00+05:30`;
const end = (p: Period) => `${addDays(p.to, 1)}T00:00:00+05:30`;
const n = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const opt = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

const stageRank = sql`CASE x WHEN 'registered' THEN 1 WHEN 'sourcing' THEN 2 WHEN 'quotes_in' THEN 3
  WHEN 'quoted' THEN 4 WHEN 'won' THEN 5 ELSE 0 END`;
const rankOf = (column: Query) =>
  sql`(SELECT ${fragment(stageRank)} FROM (SELECT ${fragment(column)} AS x) r)`;

export interface Summary {
  received: number;
  fresh: number;
  reference: number;
  quotesSent: number;
  quotedValue: number;
  won: number;
  lost: number;
  winRate?: number;
  wonValue: number;
  margin?: number;
  marginPct?: number;
  openNow: number;
}

export interface Funnel {
  stage: string;
  count: number;
}

export interface Timing {
  label: string;
  hint: string;
  medianHours?: number;
  count: number;
}

export interface Report {
  period: Period;
  summary: Summary;
  funnel: Funnel[];
  lostReasons: { reason: string; count: number }[];
  sources: { label: string; count: number; won: number }[];
  referrers: { name: string; enquiries: number; won: number; value: number }[];
  timings: Timing[];
  suppliers: {
    name: string;
    asked: number;
    replied: number;
    medianReplyHours?: number;
    prices: number;
    chosen: number;
    wonLines: number;
  }[];
  ingredients: { name: string; enquiries: number; kg: number; won: number; lost: number }[];
  buyers: { name: string; enquiries: number; won: number; value: number }[];
  team: {
    name: string;
    owned: number;
    quoted: number;
    won: number;
    lost: number;
    overdue: number;
  }[];
  followUps: { buyerOverdue: number; supplierOverdue: number; noReply: number; chased: number };
  trend: { month: string; received: number; won: number; lost: number }[];
}

const sourceLabels: Record<string, string> = {
  website: "Website",
  email: "Email",
  phone: "Phone",
  whatsapp: "WhatsApp",
  other: "Other",
};

export async function getReport(db: Db, period: Period, now = new Date()): Promise<Report> {
  const a = start(period);
  const b = end(period);
  const today = todayIso(now);
  const q = (query: Query) => db.query(query);
  const one = (query: Query) => db.query(query).then((rows) => rows[0] ?? {});
  const created = sql`e.deleted_at IS NULL AND e.created_at >= ${a} AND e.created_at < ${b}`;
  const closed = sql`e.deleted_at IS NULL AND e.closed_at >= ${a} AND e.closed_at < ${b}`;
  // The value of a quotation before GST: quantity × price over its lines.
  const quoteValue = sql`(SELECT coalesce(sum(coalesce(l.quantity, 1) * l.price), 0)
    FROM quotation_lines l WHERE l.quotation_id = qt.id AND l.price IS NOT NULL)`;

  const [
    received,
    quotes,
    outcome,
    margin,
    open,
    funnelRows,
    lost,
    sources,
    referrers,
    timings,
    replyTime,
    suppliers,
    ingredients,
    buyers,
    team,
    followUps,
    trend,
  ] = await Promise.all([
    one(sql`SELECT count(*)::int AS n,
        count(*) FILTER (WHERE e.enquiry_type = 'reference')::int AS reference
      FROM enquiries e WHERE ${fragment(created)}`),
    one(sql`SELECT count(DISTINCT qt.number)::int AS n,
        coalesce(sum(${fragment(quoteValue)}) FILTER (WHERE qt.status IN ('sent', 'accepted')), 0) AS value
      FROM quotations qt JOIN enquiries e ON e.id = qt.enquiry_id
      WHERE e.deleted_at IS NULL AND qt.sent_at >= ${a} AND qt.sent_at < ${b}`),
    one(sql`SELECT count(*) FILTER (WHERE e.status = 'won')::int AS won,
        count(*) FILTER (WHERE e.status = 'lost')::int AS lost,
        coalesce(sum(coalesce(e.order_value, (SELECT ${fragment(quoteValue)} FROM quotations qt
          WHERE qt.enquiry_id = e.id AND qt.status = 'accepted' ORDER BY qt.number DESC, qt.revision DESC LIMIT 1)))
          FILTER (WHERE e.status = 'won'), 0) AS value
      FROM enquiries e WHERE ${fragment(closed)} AND e.status IN ('won', 'lost')`),
    one(sql`SELECT coalesce(sum(coalesce(l.quantity, 1) * l.price), 0) AS sales,
        coalesce(sum(coalesce(l.quantity, 1) * (l.price - l.cost)), 0) AS margin,
        count(l.id)::int AS lines
      FROM enquiries e JOIN quotations qt ON qt.enquiry_id = e.id AND qt.status = 'accepted'
      JOIN quotation_lines l ON l.quotation_id = qt.id
      WHERE ${fragment(closed)} AND e.status = 'won' AND l.kind = 'product' AND l.price IS NOT NULL
        AND l.cost IS NOT NULL AND l.cost_currency = 'INR'`),
    one(sql`SELECT count(*)::int AS n FROM enquiries e
      WHERE e.deleted_at IS NULL AND e.status IN ('registered', 'sourcing', 'quotes_in', 'quoted')`),
    q(sql`SELECT greatest(${fragment(rankOf(sql`e.status`))},
          coalesce((SELECT max(${fragment(rankOf(sql`v.to_status`))}) FROM enquiry_events v
            WHERE v.enquiry_id = e.id AND v.type = 'status_change'), 0)) AS reached, e.status
      FROM enquiries e WHERE ${fragment(created)}`),
    q(sql`SELECT r AS reason, count(*)::int AS n FROM enquiries e,
        unnest(string_to_array(nullif(e.lost_reason, ''), ', ')) AS r
      WHERE ${fragment(closed)} AND e.status = 'lost' GROUP BY r ORDER BY n DESC, r`),
    q(sql`SELECT CASE WHEN e.enquiry_type = 'reference' THEN 'reference' ELSE e.source END AS k,
        count(*)::int AS n, count(*) FILTER (WHERE e.status = 'won')::int AS won
      FROM enquiries e WHERE ${fragment(created)} GROUP BY k ORDER BY n DESC`),
    q(sql`SELECT coalesce(nullif(c.organisation, ''), nullif(c.name, ''), e.referrer->>'business', 'Not named') AS name,
        count(*)::int AS n, count(*) FILTER (WHERE e.status = 'won')::int AS won,
        coalesce(sum(e.order_value) FILTER (WHERE e.status = 'won'), 0) AS value
      FROM enquiries e LEFT JOIN customers c ON c.id = e.referrer_id
      WHERE ${fragment(created)} AND e.enquiry_type = 'reference'
      GROUP BY 1 ORDER BY n DESC, name LIMIT 15`),
    one(sql`SELECT
        percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM t.rfq - t.created) / 3600)
          FILTER (WHERE t.rfq IS NOT NULL) AS to_rfq,
        count(t.rfq)::int AS to_rfq_n,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM t.price - t.rfq) / 3600)
          FILTER (WHERE t.price IS NOT NULL AND t.rfq IS NOT NULL AND t.price >= t.rfq) AS to_price,
        count(t.price) FILTER (WHERE t.rfq IS NOT NULL AND t.price >= t.rfq)::int AS to_price_n,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM t.quote - t.created) / 3600)
          FILTER (WHERE t.quote IS NOT NULL) AS to_quote,
        count(t.quote)::int AS to_quote_n,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM t.closed - t.quote) / 3600)
          FILTER (WHERE t.closed IS NOT NULL AND t.quote IS NOT NULL AND t.closed >= t.quote) AS to_close,
        count(t.closed) FILTER (WHERE t.quote IS NOT NULL AND t.closed >= t.quote)::int AS to_close_n
      FROM (SELECT e.created_at AS created, e.closed_at AS closed,
          (SELECT min(es.rfq_sent_at) FROM enquiry_suppliers es WHERE es.enquiry_id = e.id) AS rfq,
          (SELECT min(x.quoted_at) FROM enquiry_quotes x WHERE x.enquiry_id = e.id AND x.status = 'quoted') AS price,
          (SELECT min(qt.sent_at) FROM quotations qt WHERE qt.enquiry_id = e.id) AS quote
        FROM enquiries e WHERE ${fragment(created)}) t`),
    one(sql`SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM es.replied_at - es.rfq_sent_at) / 3600) AS h,
        count(*)::int AS n
      FROM enquiry_suppliers es JOIN enquiries e ON e.id = es.enquiry_id
      WHERE e.deleted_at IS NULL AND es.rfq_sent_at >= ${a} AND es.rfq_sent_at < ${b}
        AND es.replied_at IS NOT NULL AND es.replied_at >= es.rfq_sent_at`),
    q(sql`SELECT sp.name, count(*)::int AS asked,
        count(es.replied_at)::int AS replied,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM es.replied_at - es.rfq_sent_at) / 3600)
          FILTER (WHERE es.replied_at >= es.rfq_sent_at) AS reply_h,
        (SELECT count(*) FROM enquiry_quotes x JOIN enquiries e2 ON e2.id = x.enquiry_id
          WHERE x.supplier_id = sp.id AND x.status = 'quoted' AND e2.deleted_at IS NULL
            AND x.quoted_at >= ${a} AND x.quoted_at < ${b})::int AS prices,
        (SELECT count(*) FROM enquiry_quotes x JOIN enquiries e2 ON e2.id = x.enquiry_id
          WHERE x.supplier_id = sp.id AND x.selected AND e2.deleted_at IS NULL
            AND x.quoted_at >= ${a} AND x.quoted_at < ${b})::int AS chosen,
        (SELECT count(*) FROM enquiry_quotes x JOIN enquiry_products p ON p.id = x.product_id
          JOIN enquiries e2 ON e2.id = x.enquiry_id
          WHERE x.supplier_id = sp.id AND x.selected AND p.outcome = 'won' AND e2.deleted_at IS NULL
            AND e2.closed_at >= ${a} AND e2.closed_at < ${b})::int AS won_lines
      FROM enquiry_suppliers es JOIN suppliers sp ON sp.id = es.supplier_id
      JOIN enquiries e ON e.id = es.enquiry_id
      WHERE e.deleted_at IS NULL AND es.rfq_sent_at >= ${a} AND es.rfq_sent_at < ${b}
      GROUP BY sp.id, sp.name ORDER BY asked DESC, sp.name LIMIT 20`),
    q(sql`SELECT min(p.name) AS name, count(DISTINCT p.enquiry_id)::int AS n,
        coalesce(sum(p.quantity) FILTER (WHERE p.unit = 'kg'), 0)
          + coalesce(sum(p.quantity) FILTER (WHERE p.unit = 'g'), 0) / 1000 AS kg,
        count(*) FILTER (WHERE p.outcome = 'won')::int AS won,
        count(*) FILTER (WHERE p.outcome = 'lost')::int AS lost
      FROM enquiry_products p JOIN enquiries e ON e.id = p.enquiry_id
      WHERE ${fragment(created)} GROUP BY lower(p.name) ORDER BY n DESC, name LIMIT 15`),
    q(sql`SELECT coalesce(nullif(c.organisation, ''), nullif(c.name, ''), nullif(e.contact->>'organisation', ''),
          nullif(e.contact->>'name', ''), 'Not named') AS name,
        count(*)::int AS n, count(*) FILTER (WHERE e.status = 'won')::int AS won,
        coalesce(sum(e.order_value) FILTER (WHERE e.status = 'won'), 0) AS value
      FROM enquiries e LEFT JOIN customers c ON c.id = e.customer_id
      WHERE ${fragment(created)} GROUP BY 1 ORDER BY n DESC, value DESC, name LIMIT 15`),
    q(sql`SELECT coalesce(u.name, 'Unassigned') AS name, count(*)::int AS owned,
        count(*) FILTER (WHERE e.status IN ('quoted', 'won') OR 'quote_sent' = ANY (e.buyer_steps))::int AS quoted,
        count(*) FILTER (WHERE e.status = 'won')::int AS won,
        count(*) FILTER (WHERE e.status = 'lost')::int AS lost,
        (SELECT count(*) FROM enquiries e3 WHERE e3.deleted_at IS NULL
          AND e3.owner_id IS NOT DISTINCT FROM u.id
          AND e3.status IN ('registered', 'sourcing', 'quotes_in', 'quoted')
          AND (e3.buyer_follow_up_on < ${today} OR EXISTS (SELECT 1 FROM enquiry_suppliers es
            WHERE es.enquiry_id = e3.id AND es.follow_up_on < ${today} AND es.status <> 'removed')))::int AS overdue
      FROM enquiries e LEFT JOIN admin_users u ON u.id = e.owner_id
      WHERE ${fragment(created)} GROUP BY u.id, u.name ORDER BY owned DESC, name`),
    one(sql`SELECT
        (SELECT count(*) FROM enquiries e WHERE e.deleted_at IS NULL
          AND e.status IN ('registered', 'sourcing', 'quotes_in', 'quoted') AND e.buyer_follow_up_on < ${today})::int AS buyer,
        (SELECT count(*) FROM enquiry_suppliers es JOIN enquiries e ON e.id = es.enquiry_id
          WHERE e.deleted_at IS NULL AND e.status IN ('registered', 'sourcing', 'quotes_in', 'quoted')
            AND es.follow_up_on < ${today} AND es.status <> 'removed')::int AS supplier,
        (SELECT count(*) FROM enquiry_suppliers es JOIN enquiries e ON e.id = es.enquiry_id
          WHERE e.deleted_at IS NULL AND es.status = 'no_reply'
            AND es.rfq_sent_at >= ${a} AND es.rfq_sent_at < ${b})::int AS no_reply,
        (SELECT coalesce(sum(es.follow_ups), 0) FROM enquiry_suppliers es JOIN enquiries e ON e.id = es.enquiry_id
          WHERE e.deleted_at IS NULL AND es.rfq_sent_at >= ${a} AND es.rfq_sent_at < ${b})::int AS chased`),
    q(sql`SELECT to_char(m, 'YYYY-MM') AS month,
        (SELECT count(*) FROM enquiries e WHERE e.deleted_at IS NULL
          AND (e.created_at AT TIME ZONE 'Asia/Kolkata') >= m
          AND (e.created_at AT TIME ZONE 'Asia/Kolkata') < m + interval '1 month')::int AS received,
        (SELECT count(*) FROM enquiries e WHERE e.deleted_at IS NULL AND e.status = 'won'
          AND (e.closed_at AT TIME ZONE 'Asia/Kolkata') >= m
          AND (e.closed_at AT TIME ZONE 'Asia/Kolkata') < m + interval '1 month')::int AS won,
        (SELECT count(*) FROM enquiries e WHERE e.deleted_at IS NULL AND e.status = 'lost'
          AND (e.closed_at AT TIME ZONE 'Asia/Kolkata') >= m
          AND (e.closed_at AT TIME ZONE 'Asia/Kolkata') < m + interval '1 month')::int AS lost
      FROM generate_series(date_trunc('month', ${`${period.to}T00:00:00`}::timestamp) - interval '11 months',
        date_trunc('month', ${`${period.to}T00:00:00`}::timestamp), interval '1 month') AS m
      ORDER BY m`),
  ]);

  const reached = (rank: number) => funnelRows.filter((r) => n(r.reached) >= rank).length;
  const won = n(outcome.won);
  const lostN = n(outcome.lost);
  const sales = n(margin.sales);
  return {
    period,
    summary: {
      received: n(received.n),
      reference: n(received.reference),
      fresh: n(received.n) - n(received.reference),
      quotesSent: n(quotes.n),
      quotedValue: n(quotes.value),
      won,
      lost: lostN,
      winRate: won + lostN ? Math.round((won / (won + lostN)) * 100) : undefined,
      wonValue: n(outcome.value),
      margin: n(margin.lines) ? n(margin.margin) : undefined,
      marginPct:
        n(margin.lines) && sales ? Math.round((n(margin.margin) / sales) * 1000) / 10 : undefined,
      openNow: n(open.n),
    },
    funnel: [
      { stage: "Registered", count: funnelRows.length },
      { stage: "Sourcing (RFQ sent)", count: reached(2) },
      { stage: "Quotes Received", count: reached(3) },
      { stage: "Quoted to Buyer", count: reached(4) },
      { stage: "Won", count: reached(5) },
    ],
    lostReasons: lost.map((r) => ({ reason: s(r.reason), count: n(r.n) })),
    sources: sources.map((r) => ({
      label: r.k === "reference" ? "Reference (partner)" : (sourceLabels[s(r.k)] ?? s(r.k)),
      count: n(r.n),
      won: n(r.won),
    })),
    referrers: referrers.map((r) => ({
      name: s(r.name),
      enquiries: n(r.n),
      won: n(r.won),
      value: n(r.value),
    })),
    timings: [
      {
        label: "Enquiry to first RFQ",
        hint: "registered → first request for prices sent",
        medianHours: opt(timings.to_rfq),
        count: n(timings.to_rfq_n),
      },
      {
        label: "Supplier reply",
        hint: "RFQ sent → that supplier replied",
        medianHours: opt(replyTime.h),
        count: n(replyTime.n),
      },
      {
        label: "RFQ to first price",
        hint: "first RFQ → first supplier price",
        medianHours: opt(timings.to_price),
        count: n(timings.to_price_n),
      },
      {
        label: "Enquiry to quote",
        hint: "registered → quotation emailed to the buyer",
        medianHours: opt(timings.to_quote),
        count: n(timings.to_quote_n),
      },
      {
        label: "Quote to decision",
        hint: "quotation sent → won or lost",
        medianHours: opt(timings.to_close),
        count: n(timings.to_close_n),
      },
    ],
    suppliers: suppliers.map((r) => ({
      name: s(r.name),
      asked: n(r.asked),
      replied: n(r.replied),
      medianReplyHours: opt(r.reply_h),
      prices: n(r.prices),
      chosen: n(r.chosen),
      wonLines: n(r.won_lines),
    })),
    ingredients: ingredients.map((r) => ({
      name: s(r.name),
      enquiries: n(r.n),
      kg: Math.round(n(r.kg) * 100) / 100,
      won: n(r.won),
      lost: n(r.lost),
    })),
    buyers: buyers.map((r) => ({
      name: s(r.name),
      enquiries: n(r.n),
      won: n(r.won),
      value: n(r.value),
    })),
    team: team.map((r) => ({
      name: s(r.name),
      owned: n(r.owned),
      quoted: n(r.quoted),
      won: n(r.won),
      lost: n(r.lost),
      overdue: n(r.overdue),
    })),
    followUps: {
      buyerOverdue: n(followUps.buyer),
      supplierOverdue: n(followUps.supplier),
      noReply: n(followUps.no_reply),
      chased: n(followUps.chased),
    },
    trend: trend.map((r) => ({
      month: s(r.month),
      received: n(r.received),
      won: n(r.won),
      lost: n(r.lost),
    })),
  };
}

/** How long something took, in words: "3.5 h", "2.1 days". */
export function durationText(hours: number | undefined) {
  if (hours === undefined || Number.isNaN(hours)) return "–";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 48) return `${Math.round(hours * 10) / 10} h`;
  return `${Math.round((hours / 24) * 10) / 10} days`;
}

/** Each report table as rows of cells, for the CSV download. */
export function reportTables(
  r: Report,
): Record<string, { title: string; rows: (string | number)[][] }> {
  return {
    suppliers: {
      title: "Supplier performance",
      rows: [
        [
          "Supplier",
          "RFQs sent",
          "Replied",
          "Reply rate %",
          "Median reply (hours)",
          "Prices given",
          "Chosen",
          "Won lines",
        ],
        ...r.suppliers.map((x) => [
          x.name,
          x.asked,
          x.replied,
          x.asked ? Math.round((x.replied / x.asked) * 100) : 0,
          x.medianReplyHours === undefined ? "" : Math.round(x.medianReplyHours * 10) / 10,
          x.prices,
          x.chosen,
          x.wonLines,
        ]),
      ],
    },
    ingredients: {
      title: "Ingredients asked for",
      rows: [
        ["Ingredient", "Enquiries", "Total kg", "Won", "Lost"],
        ...r.ingredients.map((x) => [x.name, x.enquiries, x.kg, x.won, x.lost]),
      ],
    },
    buyers: {
      title: "Top buyers",
      rows: [
        ["Buyer", "Enquiries", "Won", "Order value (INR)"],
        ...r.buyers.map((x) => [x.name, x.enquiries, x.won, x.value]),
      ],
    },
    referrers: {
      title: "Referral partners",
      rows: [
        ["Referral partner", "Enquiries", "Won", "Order value (INR)"],
        ...r.referrers.map((x) => [x.name, x.enquiries, x.won, x.value]),
      ],
    },
    team: {
      title: "Team",
      rows: [
        ["Owner", "Enquiries", "Quoted", "Won", "Lost", "Overdue follow-ups now"],
        ...r.team.map((x) => [x.name, x.owned, x.quoted, x.won, x.lost, x.overdue]),
      ],
    },
    trend: {
      title: "Monthly trend",
      rows: [
        ["Month", "Received", "Won", "Lost"],
        ...r.trend.map((x) => [x.month, x.received, x.won, x.lost]),
      ],
    },
    lost: {
      title: "Lost reasons",
      rows: [["Reason", "Enquiries"], ...r.lostReasons.map((x) => [x.reason, x.count])],
    },
    sources: {
      title: "Where enquiries came from",
      rows: [["Source", "Enquiries", "Won"], ...r.sources.map((x) => [x.label, x.count, x.won])],
    },
  };
}
