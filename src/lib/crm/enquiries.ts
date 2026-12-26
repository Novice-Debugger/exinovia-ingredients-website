import { fragment, joinSql, sql, type Db, type Query, type Row } from "@/lib/admin/db";
import type { ResolvedIngredient } from "@/lib/admin/ingredient-match";
import { enquiryReferencePrefix } from "@/config/enquiries";
import {
  referenceSequenceWidth,
  referenceSeriesDigit,
  referenceYear,
} from "@/lib/enquiry/reference";
import type { ResolvedLine } from "@/lib/enquiry/types";
import { addDays, CRM_TIME_ZONE, todayIso } from "./dates";
import { getSettings } from "./settings";
import {
  isStage,
  openStages,
  type BuyerStep,
  type EnquiryType,
  type Source,
  type Stage,
} from "./values";

/**
 * Registered enquiries in the CRM: the list, the counts per stage, one enquiry with its products,
 * and the buyer side's changes (stage, owner, buyer steps, follow-up, notes, outcome). No Next.js
 * imports, so it is tested against PGlite.
 */

/** What the CRM needs from the catalogue: matching typed names, and a product's CAS and category. */
export interface CatalogLookup {
  resolve(name: string): ResolvedIngredient | undefined;
  product(slug: string): { name: string; cas?: string; category: string } | undefined;
}

export interface Customer {
  name: string;
  organisation: string;
  email: string;
  phone: string;
}

export interface Referrer {
  business: string;
  email: string;
}

export interface CrmProduct {
  id: string;
  position: number;
  ingredientKey: string;
  productSlug?: string;
  name: string;
  cas: string;
  grade: string;
  quantity?: number;
  unit: string;
  packing: string;
  notes: string;
  outcome: "open" | "won" | "lost";
  lostReason: string;
}

export interface EnquirySummary {
  id: string;
  reference: string;
  createdAt: Date;
  stage: Stage;
  type: EnquiryType;
  source: Source;
  kind: string;
  customer: Customer;
  referrer?: Referrer;
  products: { name: string; quantity?: number; unit: string }[];
  ownerId?: string;
  ownerName?: string;
  customerId?: string;
  referrerId?: string;
  buyerSteps: BuyerStep[];
  buyerFollowUpOn?: string;
  /** The earliest supplier follow-up, and how many suppliers share that date. */
  supplierFollowUpOn?: string;
  supplierFollowUpCount: number;
  supplierFollowUpName?: string;
  suppliersAsked: number;
  suppliersReplied: number;
  quotesIn: number;
  productsPriced: number;
  /** For a returning buyer: this is their nth enquiry (1 for the first). */
  repeatNo: number;
  /** The latest thing that happened on the enquiry, for the list's last-note column. */
  lastNote?: LastNote;
  deletedAt?: Date;
  deletedBy?: string;
}

export interface LastNote {
  text: string;
  at: Date;
  /** email_in, email_out, call, note, system */
  kind: "email_in" | "email_out" | "call" | "note" | "system";
}

export interface EnquiryDetail extends EnquirySummary {
  deliverTo: string;
  neededBy: string;
  message: string;
  fields: Record<string, string>;
  pasted?: string;
  sourcePath?: string;
  thankReferrer: boolean;
  buyerFollowUpReason: string;
  orderValue?: number;
  lostReason: string;
  closedAt?: Date;
  customerAcknowledgement: string;
  productRows: CrmProduct[];
}

/** Whose enquiries: everyone's, mine, the rest of the team's, nobody's, or the deleted ones. */
export type EnquiryView = "all" | "mine" | "team" | "unassigned" | "deleted";
export type FollowUpGroup = "today" | "pending" | "overdue";
/** Columns the list can sort by from the column header menus. */
export const sortColumns = [
  "reference",
  "buyer",
  "poc",
  "product",
  "source",
  "created",
  "stage",
  "followUp",
  "note",
] as const;
export type SortColumn = (typeof sortColumns)[number];
/** Columns with a search box in their header menu. */
export const filterColumns = ["reference", "buyer", "poc", "product", "source", "note"] as const;
export type FilterColumn = (typeof filterColumns)[number];

export type EnquirySort =
  | "created_desc"
  | "created_asc"
  | "follow_up"
  | "reference"
  | `${SortColumn}_asc`
  | `${SortColumn}_desc`;

export const isEnquirySort = (v: unknown): v is EnquirySort =>
  typeof v === "string" &&
  (["created_desc", "created_asc", "follow_up", "reference"].includes(v) ||
    sortColumns.some((c) => v === `${c}_asc` || v === `${c}_desc`));

export interface EnquiryFilter {
  /** A stage, or "active" for every open stage. */
  stage?: Stage | "active";
  view?: EnquiryView;
  /** The signed-in user, for "mine" and "team". */
  userId?: string;
  /** Today's follow-ups, yesterday's not done (pending), or older (overdue). */
  followUp?: FollowUpGroup;
  /** Which date the from / to range applies to. */
  dateField?: "created" | "follow_up";
  from?: string;
  to?: string;
  sort?: EnquirySort;
  source?: Source;
  /** A user id, or "none" for enquiries nobody owns. */
  owner?: string;
  query?: string;
  /** Header-menu searches: the column contains this text. */
  columns?: Partial<Record<FilterColumn, string>>;
  /** Header-menu value lists: the column is exactly one of these. */
  values?: Partial<Record<FilterColumn, string[]>>;
  followUpsDue?: boolean;
  waitingOnSuppliers?: boolean;
  limit?: number;
  offset?: number;
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const num = (v: unknown) => (v === null || v === undefined || v === "" ? undefined : Number(v));
const isoDate = (v: unknown) =>
  v === null || v === undefined
    ? undefined
    : v instanceof Date
      ? v.toISOString().slice(0, 10)
      : String(v).slice(0, 10);
const json = <T>(v: unknown, fallback: T): T =>
  v === null || v === undefined
    ? fallback
    : typeof v === "string"
      ? (JSON.parse(v) as T)
      : (v as T);
export const validId = (id: unknown): id is string =>
  typeof id === "string" && /^\d{1,18}$/.test(id);

const toCustomer = (contact: Record<string, string>): Customer => ({
  name: contact.name ?? "",
  organisation: contact.organisation ?? "",
  email: contact.email ?? "",
  phone: contact.phone ?? "",
});

const toProduct = (row: Row): CrmProduct => ({
  id: String(row.id),
  position: Number(row.position ?? 0),
  ingredientKey: str(row.ingredient_key),
  productSlug: (row.product_slug as string | null) ?? undefined,
  name: str(row.name),
  cas: str(row.cas),
  grade: str(row.grade),
  quantity: num(row.quantity),
  unit: str(row.unit) || "kg",
  packing: str(row.packing),
  notes: str(row.notes),
  outcome: row.outcome === "won" || row.outcome === "lost" ? row.outcome : "open",
  lostReason: str(row.lost_reason),
});

function toSummary(row: Row): EnquirySummary {
  const referrer = json<Referrer | null>(row.referrer, null);
  return {
    id: String(row.id),
    reference: str(row.reference),
    createdAt: new Date(row.created_at as string),
    stage: isStage(row.status) ? row.status : "registered",
    type: row.enquiry_type === "reference" ? "reference" : "fresh",
    source: (str(row.source) || "website") as Source,
    kind: str(row.kind),
    customer: toCustomer(json(row.contact, {})),
    referrer: referrer?.business || referrer?.email ? referrer : undefined,
    products: json<{ name: string; quantity: number | null; unit: string }[]>(
      row.product_list,
      [],
    ).map((p) => ({ name: p.name, quantity: p.quantity ?? undefined, unit: p.unit || "kg" })),
    ownerId: row.owner_id === null || row.owner_id === undefined ? undefined : String(row.owner_id),
    ownerName: (row.owner_name as string | null) ?? undefined,
    customerId:
      row.customer_id === null || row.customer_id === undefined
        ? undefined
        : String(row.customer_id),
    referrerId:
      row.referrer_id === null || row.referrer_id === undefined
        ? undefined
        : String(row.referrer_id),
    buyerSteps: ((row.buyer_steps as string[] | null) ?? []) as BuyerStep[],
    buyerFollowUpOn: isoDate(row.buyer_follow_up_text),
    supplierFollowUpOn: isoDate(row.supplier_follow_up_on),
    supplierFollowUpCount: Number(row.supplier_follow_up_count ?? 0),
    supplierFollowUpName: (row.supplier_follow_up_name as string | null) ?? undefined,
    suppliersAsked: Number(row.suppliers_asked ?? 0),
    suppliersReplied: Number(row.suppliers_replied ?? 0),
    quotesIn: Number(row.quotes_in ?? 0),
    productsPriced: Number(row.products_priced ?? 0),
    repeatNo: Number(row.repeat_no ?? 1) || 1,
    lastNote: toLastNote(json<Record<string, unknown> | null>(row.last_event, null)),
    deletedAt: row.deleted_at ? new Date(row.deleted_at as string) : undefined,
    deletedBy: row.deleted_at ? str(row.deleted_by) : undefined,
  };
}

function toLastNote(v: Record<string, unknown> | null): LastNote | undefined {
  if (!v || !v.at) return undefined;
  const type = str(v.type);
  const kind: LastNote["kind"] =
    type === "email"
      ? v.direction === "out"
        ? "email_out"
        : "email_in"
      : type === "rfq_sent" || type === "quotation" || type === "thank_you_draft"
        ? "email_out"
        : type === "call"
          ? "call"
          : type === "note"
            ? "note"
            : "system";
  return { text: str(v.note), at: new Date(str(v.at)), kind };
}

/** Columns every list and detail query adds to enquiries e. */
const summaryColumns = sql`
  e.*, u.name AS owner_name, e.buyer_follow_up_on::text AS buyer_follow_up_text,
  (SELECT coalesce(json_agg(json_build_object('name', p.name, 'quantity', p.quantity, 'unit', p.unit)
      ORDER BY p.position, p.id), '[]'::json) FROM enquiry_products p WHERE p.enquiry_id = e.id) AS product_list,
  (SELECT count(*) FROM enquiry_suppliers s WHERE s.enquiry_id = e.id
      AND s.status IN ('asked', 'replied', 'no_reply')) AS suppliers_asked,
  (SELECT count(*) FROM enquiry_suppliers s WHERE s.enquiry_id = e.id AND s.status = 'replied') AS suppliers_replied,
  (SELECT count(*) FROM enquiry_quotes q WHERE q.enquiry_id = e.id AND q.status = 'quoted') AS quotes_in,
  (SELECT count(DISTINCT q.product_id) FROM enquiry_quotes q WHERE q.enquiry_id = e.id AND q.status = 'quoted') AS products_priced,
  f.follow_up_on::text AS supplier_follow_up_on, f.n AS supplier_follow_up_count, f.name AS supplier_follow_up_name,
  CASE WHEN e.customer_id IS NULL THEN 1 ELSE (SELECT count(*) FROM enquiries e2
    WHERE e2.customer_id = e.customer_id AND e2.deleted_at IS NULL
      AND (e2.created_at, e2.id) <= (e.created_at, e.id)) END AS repeat_no,
  (SELECT json_build_object('type', v.type, 'note', v.note, 'at', v.created_at,
      'direction', v.meta->>'direction')
    FROM enquiry_events v WHERE v.enquiry_id = e.id
      AND v.type NOT IN ('product', 'products_cleared', 'owner', 'follow_up', 'selected',
        'supplier_added', 'supplier_removed', 'deleted', 'restored')
    ORDER BY v.created_at DESC, v.id DESC LIMIT 1) AS last_event`;

/** The earliest open supplier follow-up per enquiry. */
const followUpJoin = sql`
  LEFT JOIN admin_users u ON u.id = e.owner_id
  LEFT JOIN LATERAL (
    SELECT min(s.follow_up_on) AS follow_up_on,
      count(*) FILTER (WHERE s.follow_up_on = (SELECT min(s2.follow_up_on) FROM enquiry_suppliers s2
        WHERE s2.enquiry_id = e.id AND s2.follow_up_on IS NOT NULL AND s2.status <> 'removed')) AS n,
      (SELECT sp.name FROM enquiry_suppliers s3 JOIN suppliers sp ON sp.id = s3.supplier_id
        WHERE s3.enquiry_id = e.id AND s3.follow_up_on IS NOT NULL AND s3.status <> 'removed'
        ORDER BY s3.follow_up_on, sp.name LIMIT 1) AS name
    FROM enquiry_suppliers s
    WHERE s.enquiry_id = e.id AND s.follow_up_on IS NOT NULL AND s.status <> 'removed'
  ) f ON TRUE`;

/** An open enquiry's next follow-up: the buyer's or the earliest supplier's, whichever is first. */
const nextFollowUp = sql`least(e.buyer_follow_up_on, f.follow_up_on)`;
const openSql = sql`e.status IN ('registered', 'sourcing', 'quotes_in', 'quoted')`;

/** What each list column shows, as SQL, for sorting, header searches and suggestions. */
const columnText: Record<FilterColumn, Query> = {
  reference: sql`e.reference`,
  buyer: sql`coalesce(nullif(e.contact->>'organisation', ''), nullif(e.contact->>'name', ''), '')`,
  poc: sql`coalesce(e.contact->>'name', '')`,
  product: sql`coalesce((SELECT p.name FROM enquiry_products p WHERE p.enquiry_id = e.id
    ORDER BY p.position, p.id LIMIT 1), '')`,
  source: sql`CASE WHEN e.enquiry_type = 'reference'
    THEN 'Reference · ' || coalesce(nullif(e.referrer->>'business', ''), 'Partner business')
    ELSE CASE e.source WHEN 'website' THEN 'Website' WHEN 'email' THEN 'Email'
      WHEN 'phone' THEN 'Phone' WHEN 'whatsapp' THEN 'WhatsApp' ELSE 'Other' END END`,
  note: sql`coalesce((SELECT v.note FROM enquiry_events v WHERE v.enquiry_id = e.id
    AND v.type NOT IN ('product', 'products_cleared', 'owner', 'follow_up', 'selected',
      'supplier_added', 'supplier_removed', 'deleted', 'restored')
    ORDER BY v.created_at DESC, v.id DESC LIMIT 1), '')`,
};
const lastActivity = sql`(SELECT max(v.created_at) FROM enquiry_events v WHERE v.enquiry_id = e.id)`;
const stageOrder = sql`CASE e.status WHEN 'registered' THEN 1 WHEN 'sourcing' THEN 2
  WHEN 'quotes_in' THEN 3 WHEN 'quoted' THEN 4 WHEN 'won' THEN 5 ELSE 6 END`;
const likeText = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

function filterSql(filter: EnquiryFilter, today: string): Query {
  const parts: Query[] = [
    filter.view === "deleted" ? sql`e.deleted_at IS NOT NULL` : sql`e.deleted_at IS NULL`,
  ];
  if (filter.stage === "active") parts.push(openSql);
  else if (filter.stage) parts.push(sql`e.status = ${filter.stage}`);
  if (filter.view === "mine" && validId(filter.userId))
    parts.push(sql`e.owner_id = ${filter.userId}`);
  if (filter.view === "team" && validId(filter.userId))
    parts.push(sql`e.owner_id IS NOT NULL AND e.owner_id <> ${filter.userId}`);
  if (filter.view === "unassigned") parts.push(sql`e.owner_id IS NULL`);
  if (filter.followUp) {
    const yesterday = addDays(today, -1);
    parts.push(openSql);
    parts.push(
      filter.followUp === "today"
        ? sql`${fragment(nextFollowUp)} = ${today}`
        : filter.followUp === "pending"
          ? sql`${fragment(nextFollowUp)} = ${yesterday}`
          : sql`${fragment(nextFollowUp)} < ${yesterday}`,
    );
  }
  const dateColumn =
    filter.dateField === "follow_up"
      ? nextFollowUp
      : sql`(e.created_at AT TIME ZONE ${CRM_TIME_ZONE})::date`;
  if (filter.from && /^\d{4}-\d{2}-\d{2}$/.test(filter.from))
    parts.push(sql`${fragment(dateColumn)} >= ${filter.from}`);
  if (filter.to && /^\d{4}-\d{2}-\d{2}$/.test(filter.to))
    parts.push(sql`${fragment(dateColumn)} <= ${filter.to}`);
  if (filter.source) parts.push(sql`e.source = ${filter.source}`);
  if (filter.owner === "none") parts.push(sql`e.owner_id IS NULL`);
  else if (validId(filter.owner)) parts.push(sql`e.owner_id = ${filter.owner}`);
  if (filter.query) {
    const like = `%${filter.query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    parts.push(sql`(e.reference ILIKE ${like} OR e.contact->>'name' ILIKE ${like}
      OR e.contact->>'organisation' ILIKE ${like} OR e.contact->>'email' ILIKE ${like}
      OR e.contact->>'phone' ILIKE ${like} OR e.referrer->>'business' ILIKE ${like}
      OR EXISTS (SELECT 1 FROM enquiry_products p WHERE p.enquiry_id = e.id
        AND (p.name ILIKE ${like} OR p.cas ILIKE ${like})))`);
  }
  for (const column of filterColumns) {
    const text = filter.columns?.[column];
    if (!text) continue;
    parts.push(
      column === "product"
        ? sql`EXISTS (SELECT 1 FROM enquiry_products p WHERE p.enquiry_id = e.id
            AND p.name ILIKE ${likeText(text)})`
        : sql`${fragment(columnText[column])} ILIKE ${likeText(text)}`,
    );
  }
  for (const column of filterColumns) {
    const list = filter.values?.[column];
    if (!list?.length) continue;
    parts.push(
      column === "product"
        ? sql`EXISTS (SELECT 1 FROM enquiry_products p WHERE p.enquiry_id = e.id
            AND p.name = ANY (${list}::text[]))`
        : column === "note"
          ? sql`left(${fragment(columnText.note)}, 120) = ANY (${list}::text[])`
          : sql`${fragment(columnText[column])} = ANY (${list}::text[])`,
    );
  }
  if (filter.followUpsDue)
    parts.push(sql`${fragment(nextFollowUp)} <= ${today} AND ${fragment(openSql)}`);
  if (filter.waitingOnSuppliers)
    parts.push(
      sql`EXISTS (SELECT 1 FROM enquiry_suppliers s WHERE s.enquiry_id = e.id AND s.status = 'asked')`,
    );
  return joinSql(parts, " AND ");
}

export async function listEnquiries(
  db: Db,
  filter: EnquiryFilter = {},
  now = new Date(),
): Promise<{ rows: EnquirySummary[]; total: number }> {
  const today = todayIso(now);
  const where = filterSql(filter, today);
  const limit = Math.min(filter.limit ?? 25, 500);
  const [rows, [count]] = await Promise.all([
    db.query(sql`
      SELECT ${fragment(summaryColumns)} FROM enquiries e ${fragment(followUpJoin)}
      WHERE ${fragment(where)}
      ORDER BY ${fragment(orderSql(filter.sort))} LIMIT ${limit} OFFSET ${filter.offset ?? 0}`),
    db.query(sql`
      SELECT count(*)::int AS n FROM enquiries e ${fragment(followUpJoin)} WHERE ${fragment(where)}`),
  ]);
  return { rows: rows.map(toSummary), total: Number(count?.n ?? 0) };
}

/**
 * Up to five values for a header search: what that column holds in the current list (with the
 * column's own search left out), matching the typed text. Values starting with it come first,
 * then the most common.
 */
export async function suggestColumn(
  db: Db,
  column: FilterColumn,
  text: string,
  filter: EnquiryFilter = {},
  now = new Date(),
): Promise<{ value: string; count: number }[]> {
  const typed = text.trim().slice(0, 80);
  const where = filterSql(
    { ...filter, columns: { ...filter.columns, [column]: undefined } },
    todayIso(now),
  );
  const starts = `${typed.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const like = likeText(typed);
  const value =
    column === "note"
      ? sql`left(${fragment(columnText.note)}, 120)`
      : column === "product"
        ? sql`p.name`
        : columnText[column];
  const from =
    column === "product"
      ? sql`enquiries e ${fragment(followUpJoin)} JOIN enquiry_products p ON p.enquiry_id = e.id`
      : sql`enquiries e ${fragment(followUpJoin)}`;
  const rows = await db.query(sql`
    SELECT x.value, count(*)::int AS n FROM (
      SELECT ${fragment(value)} AS value FROM ${fragment(from)} WHERE ${fragment(where)}
    ) x
    WHERE x.value <> '' AND x.value ILIKE ${like}
    GROUP BY x.value
    ORDER BY (x.value ILIKE ${starts}) DESC, n DESC, lower(x.value)
    LIMIT 5`);
  return rows.map((r) => ({ value: String(r.value), count: Number(r.n) }));
}

/**
 * The values a column holds in the current list (its own search and value list left out), A to Z,
 * for the header menu's tick list. Optionally only values containing the typed text.
 */
export async function columnValues(
  db: Db,
  column: FilterColumn,
  text: string,
  filter: EnquiryFilter = {},
  now = new Date(),
  limit = 60,
): Promise<{ value: string; count: number }[]> {
  const typed = text.trim().slice(0, 80);
  const where = filterSql(
    {
      ...filter,
      columns: { ...filter.columns, [column]: undefined },
      values: { ...filter.values, [column]: undefined },
    },
    todayIso(now),
  );
  const value =
    column === "note"
      ? sql`left(${fragment(columnText.note)}, 120)`
      : column === "product"
        ? sql`p.name`
        : columnText[column];
  const from =
    column === "product"
      ? sql`enquiries e ${fragment(followUpJoin)} JOIN enquiry_products p ON p.enquiry_id = e.id`
      : sql`enquiries e ${fragment(followUpJoin)}`;
  const rows = await db.query(sql`
    SELECT x.value, count(*)::int AS n FROM (
      SELECT ${fragment(value)} AS value FROM ${fragment(from)} WHERE ${fragment(where)}
    ) x
    WHERE x.value <> '' AND x.value ILIKE ${likeText(typed)}
    GROUP BY x.value
    ORDER BY lower(x.value)
    LIMIT ${limit}`);
  return rows.map((r) => ({ value: String(r.value), count: Number(r.n) }));
}

function orderSql(sort: EnquirySort | undefined): Query {
  const match = sort?.match(/^(\w+)_(asc|desc)$/);
  const column = match?.[1] as SortColumn | undefined;
  if (match && column && sortColumns.includes(column) && column !== "created") {
    const dir = match[2] === "asc" ? sql`ASC` : sql`DESC`;
    const expr =
      column === "stage"
        ? stageOrder
        : column === "followUp"
          ? nextFollowUp
          : column === "note"
            ? lastActivity
            : sql`lower(${fragment(columnText[column])})`;
    // Empty values always go last, whichever way.
    return sql`${fragment(expr)} ${fragment(dir)} NULLS LAST, e.created_at DESC, e.id DESC`;
  }
  return legacyOrder(sort);
}

const legacyOrder = (sort: EnquirySort | undefined): Query =>
  sort === "created_asc"
    ? sql`e.created_at ASC, e.id ASC`
    : sort === "follow_up"
      ? sql`${fragment(nextFollowUp)} ASC NULLS LAST, e.created_at DESC, e.id DESC`
      : sort === "reference"
        ? sql`e.reference DESC`
        : sql`e.created_at DESC, e.id DESC`;

export interface StageCounts {
  byStage: Record<Stage, number>;
  followUpsDue: number;
  total: number;
}

export interface ListCounts {
  byStage: Record<Stage, number>;
  active: number;
  views: Record<EnquiryView, number>;
  followUps: Record<FollowUpGroup, number>;
}

const emptyStages = (): Record<Stage, number> => ({
  registered: 0,
  sourcing: 0,
  quotes_in: 0,
  quoted: 0,
  won: 0,
  lost: 0,
});

/**
 * Counts for the enquiry list's tabs: stages within the chosen view, the views themselves, and the
 * follow-up groups (today, pending = due yesterday, overdue = older), all within the chosen view.
 */
export async function listCounts(
  db: Db,
  view: EnquiryView,
  userId: string,
  now = new Date(),
): Promise<ListCounts> {
  const today = todayIso(now);
  const yesterday = addDays(today, -1);
  const where = filterSql({ view, userId }, today);
  const [stageRows, [v], [fu]] = await Promise.all([
    db.query(sql`
      SELECT e.status, count(*)::int AS n FROM enquiries e ${fragment(followUpJoin)}
      WHERE ${fragment(where)} GROUP BY e.status`),
    db.query(sql`
      SELECT count(*) FILTER (WHERE e.deleted_at IS NULL)::int AS all_n,
        count(*) FILTER (WHERE e.deleted_at IS NULL AND e.owner_id = ${userId})::int AS mine,
        count(*) FILTER (WHERE e.deleted_at IS NULL AND e.owner_id IS NOT NULL
          AND e.owner_id <> ${userId})::int AS team,
        count(*) FILTER (WHERE e.deleted_at IS NULL AND e.owner_id IS NULL)::int AS unassigned,
        count(*) FILTER (WHERE e.deleted_at IS NOT NULL)::int AS deleted
      FROM enquiries e`),
    db.query(sql`
      SELECT count(*) FILTER (WHERE ${fragment(nextFollowUp)} = ${today})::int AS today,
        count(*) FILTER (WHERE ${fragment(nextFollowUp)} = ${yesterday})::int AS pending,
        count(*) FILTER (WHERE ${fragment(nextFollowUp)} < ${yesterday})::int AS overdue
      FROM enquiries e ${fragment(followUpJoin)} WHERE ${fragment(where)} AND ${fragment(openSql)}`),
  ]);
  const byStage = emptyStages();
  for (const row of stageRows) if (isStage(row.status)) byStage[row.status] += Number(row.n);
  return {
    byStage,
    active: openStages.reduce((n, s) => n + byStage[s], 0),
    views: {
      all: Number(v?.all_n ?? 0),
      mine: Number(v?.mine ?? 0),
      team: Number(v?.team ?? 0),
      unassigned: Number(v?.unassigned ?? 0),
      deleted: Number(v?.deleted ?? 0),
    },
    followUps: {
      today: Number(fu?.today ?? 0),
      pending: Number(fu?.pending ?? 0),
      overdue: Number(fu?.overdue ?? 0),
    },
  };
}

export async function stageCounts(db: Db, now = new Date()): Promise<StageCounts> {
  const today = todayIso(now);
  const rows = await db.query(
    sql`SELECT status, count(*)::int AS n FROM enquiries WHERE deleted_at IS NULL GROUP BY status`,
  );
  const byStage = emptyStages();
  let total = 0;
  for (const row of rows) {
    if (isStage(row.status)) byStage[row.status] += Number(row.n);
    total += Number(row.n);
  }
  const [due] = await db.query(sql`
    SELECT count(*)::int AS n FROM enquiries e ${fragment(followUpJoin)}
    WHERE ${fragment(filterSql({ followUpsDue: true }, today))}`);
  return { byStage, followUpsDue: Number(due?.n ?? 0), total };
}

/* ---------- Products ---------- */

/** Product rows for an enquiry from what the website form recorded. */
export function productsFromLines(
  record: {
    product?: { slug: string; name: string; grade?: string } | null;
    lines: ResolvedLine[];
  },
  catalog: CatalogLookup,
) {
  const lines: ResolvedLine[] = [...record.lines];
  if (record.product && !lines.some((l) => l.productSlug === record.product!.slug))
    lines.unshift({
      listed: true,
      productSlug: record.product.slug,
      name: record.product.name,
      grade: record.product.grade,
    });
  return lines
    .filter((line) => line.name?.trim())
    .map((line) => {
      const fromCatalogue = line.productSlug ? catalog.product(line.productSlug) : undefined;
      const resolved: ResolvedIngredient | undefined = fromCatalogue
        ? { key: line.productSlug!, slug: line.productSlug, name: fromCatalogue.name }
        : catalog.resolve(line.name);
      return {
        ingredientKey: resolved?.key ?? `x:${line.name.toLowerCase().trim()}`,
        productSlug: resolved?.slug,
        name: resolved?.name ?? line.name.trim(),
        cas: resolved?.slug ? (catalog.product(resolved.slug)?.cas ?? "") : "",
        grade: line.gradeLabel || line.grade || line.specification || "",
        quantity: line.quantity,
        unit: line.unit || "kg",
        packing: line.packaging ?? "",
      };
    });
}

/**
 * Website enquiries arrive with their products in a JSON column; the CRM works on product rows.
 * Creates the rows once for any of the given enquiries that have none yet.
 */
export async function ensureProducts(db: Db, enquiryIds: string[], catalog: CatalogLookup) {
  const ids = enquiryIds.filter(validId);
  if (ids.length === 0) return;
  const rows = await db.query(sql`
    SELECT e.id, e.product, e.lines FROM enquiries e
    WHERE e.id = ANY (${ids}::bigint[])
      AND NOT EXISTS (SELECT 1 FROM enquiry_products p WHERE p.enquiry_id = e.id)
      AND NOT EXISTS (SELECT 1 FROM enquiry_events v WHERE v.enquiry_id = e.id AND v.type = 'products_cleared')`);
  const inserts: Query[] = [];
  for (const row of rows) {
    const products = productsFromLines(
      { product: json(row.product, null), lines: json(row.lines, []) },
      catalog,
    );
    products.forEach((p, position) => inserts.push(insertProduct(String(row.id), position, p)));
  }
  if (inserts.length) await db.batch(inserts);
}

export interface ProductInput {
  ingredientKey: string;
  productSlug?: string;
  name: string;
  cas: string;
  grade: string;
  quantity?: number;
  unit: string;
  packing: string;
}

const insertProduct = (enquiryId: string, position: number, p: ProductInput) => sql`
  INSERT INTO enquiry_products (enquiry_id, position, ingredient_key, product_slug, name, cas, grade,
    quantity, unit, packing)
  VALUES (${enquiryId}, ${position}, ${p.ingredientKey}, ${p.productSlug ?? null}, ${p.name}, ${p.cas},
    ${p.grade}, ${p.quantity ?? null}, ${p.unit}, ${p.packing})`;

export function productInput(
  raw: { name: string; grade?: string; quantity?: number; unit?: string; packing?: string },
  catalog: CatalogLookup,
): ProductInput | undefined {
  const resolved = catalog.resolve(raw.name);
  if (!resolved) return undefined;
  return {
    ingredientKey: resolved.key,
    productSlug: resolved.slug,
    name: resolved.name,
    cas: resolved.slug ? (catalog.product(resolved.slug)?.cas ?? "") : "",
    grade: (raw.grade ?? "").trim().slice(0, 200),
    quantity: raw.quantity,
    unit: raw.unit || "kg",
    packing: (raw.packing ?? "").trim().slice(0, 120),
  };
}

export async function addProduct(db: Db, enquiryId: string, input: ProductInput, actor: string) {
  await db.batch([
    sql`
      INSERT INTO enquiry_products (enquiry_id, position, ingredient_key, product_slug, name, cas, grade,
        quantity, unit, packing)
      SELECT ${enquiryId}, coalesce(max(position) + 1, 0), ${input.ingredientKey}, ${input.productSlug ?? null},
        ${input.name}, ${input.cas}, ${input.grade}, ${input.quantity ?? null}, ${input.unit}, ${input.packing}
      FROM enquiry_products WHERE enquiry_id = ${enquiryId}`,
    eventQuery(enquiryId, { type: "product", note: `Product added: ${input.name}`, actor }),
  ]);
}

export async function updateProduct(
  db: Db,
  enquiryId: string,
  productId: string,
  changes: { grade: string; quantity?: number; unit: string; packing: string },
) {
  const rows = await db.query(sql`
    UPDATE enquiry_products SET grade = ${changes.grade}, quantity = ${changes.quantity ?? null},
      unit = ${changes.unit}, packing = ${changes.packing}
    WHERE id = ${productId} AND enquiry_id = ${enquiryId} RETURNING id`);
  return rows.length > 0;
}

export async function removeProduct(db: Db, enquiryId: string, productId: string, actor: string) {
  const [row] = await db.query(
    sql`SELECT name FROM enquiry_products WHERE id = ${productId} AND enquiry_id = ${enquiryId}`,
  );
  if (!row) return false;
  await db.batch([
    sql`DELETE FROM enquiry_products WHERE id = ${productId} AND enquiry_id = ${enquiryId}`,
    // Stops ensureProducts recreating the website's products once the team has removed them all.
    eventQuery(enquiryId, {
      type: "products_cleared",
      note: `Product removed: ${str(row.name)}`,
      actor,
    }),
  ]);
  return true;
}

/* ---------- One enquiry ---------- */

export async function getEnquiry(db: Db, reference: string): Promise<EnquiryDetail | undefined> {
  const [row] = await db.query(sql`
    SELECT ${fragment(summaryColumns)} FROM enquiries e ${fragment(followUpJoin)}
    WHERE e.reference = ${reference}`);
  if (!row) return undefined;
  const products = await db.query(
    sql`SELECT * FROM enquiry_products WHERE enquiry_id = ${row.id} ORDER BY position, id`,
  );
  const fields = json<Record<string, string>>(row.fields, {});
  return {
    ...toSummary(row),
    deliverTo: str(row.deliver_to),
    neededBy: str(row.needed_by),
    message: fields.message ?? "",
    fields,
    pasted: (row.pasted as string | null) ?? undefined,
    sourcePath: (row.source_path as string | null) ?? undefined,
    thankReferrer: row.thank_referrer === true,
    buyerFollowUpReason: str(row.buyer_follow_up_reason),
    orderValue: num(row.order_value),
    lostReason: str(row.lost_reason),
    closedAt: row.closed_at ? new Date(row.closed_at as string) : undefined,
    customerAcknowledgement: str(row.customer_acknowledgement),
    productRows: products.map(toProduct),
  };
}

export async function enquiryIdOf(db: Db, reference: string) {
  const [row] = await db.query(sql`SELECT id FROM enquiries WHERE reference = ${reference}`);
  return row ? String(row.id) : undefined;
}

/* ---------- Timeline ---------- */

export interface CrmEvent {
  id: string;
  type: string;
  side: "buyer" | "supplier" | "system";
  supplierId?: string;
  fromStatus?: string;
  toStatus?: string;
  note: string;
  actor: string;
  meta: Record<string, unknown>;
  createdAt: Date;
}

export interface EventInput {
  type: string;
  side?: "buyer" | "supplier" | "system";
  supplierId?: string;
  fromStatus?: string;
  toStatus?: string;
  note?: string;
  actor?: string;
  meta?: Record<string, unknown>;
}

export const eventQuery = (enquiryId: string, e: EventInput) => sql`
  INSERT INTO enquiry_events (enquiry_id, type, side, supplier_id, from_status, to_status, note, actor, meta)
  VALUES (${enquiryId}, ${e.type}, ${e.side ?? "system"}, ${e.supplierId ?? null}, ${e.fromStatus ?? null},
    ${e.toStatus ?? null}, ${e.note ?? null}, ${e.actor ?? null}, ${JSON.stringify(e.meta ?? {})}::jsonb)`;

export async function listEvents(db: Db, enquiryId: string): Promise<CrmEvent[]> {
  const rows = await db.query(sql`
    SELECT * FROM enquiry_events WHERE enquiry_id = ${enquiryId} ORDER BY created_at DESC, id DESC`);
  return rows.map((row) => ({
    id: String(row.id),
    type: str(row.type),
    side: row.side === "supplier" ? "supplier" : row.side === "buyer" ? "buyer" : "system",
    supplierId: row.supplier_id === null ? undefined : String(row.supplier_id),
    fromStatus: (row.from_status as string | null) ?? undefined,
    toStatus: (row.to_status as string | null) ?? undefined,
    note: str(row.note),
    actor: str(row.actor),
    meta: json(row.meta, {}),
    createdAt: new Date(row.created_at as string),
  }));
}

/** A note or a logged call, on the buyer side or against one supplier. */
export async function addEntry(
  db: Db,
  enquiryId: string,
  entry: { type: "note" | "call"; side: "buyer" | "supplier"; supplierId?: string; text: string },
  actor: string,
) {
  await db.batch([
    eventQuery(enquiryId, { ...entry, note: entry.text, actor }),
    sql`UPDATE enquiries SET updated_at = now() WHERE id = ${enquiryId}`,
  ]);
}

/* ---------- Buyer side ---------- */

/** Moves the enquiry to a stage and records it. Won and lost close it; reopening clears that. */
export async function setStage(
  db: Db,
  enquiryId: string,
  stage: Stage,
  actor: string,
  options: { note?: string; lostReason?: string; automatic?: boolean } = {},
) {
  const [current] = await db.query(sql`SELECT status FROM enquiries WHERE id = ${enquiryId}`);
  if (!current || current.status === stage) return false;
  const closing = stage === "won" || stage === "lost";
  await db.batch([
    sql`
      UPDATE enquiries SET status = ${stage}, updated_at = now(),
        closed_at = ${closing ? new Date().toISOString() : null},
        lost_reason = ${stage === "lost" ? (options.lostReason ?? "") : ""},
        buyer_follow_up_on = CASE WHEN ${closing} THEN NULL ELSE buyer_follow_up_on END
      WHERE id = ${enquiryId}`,
    ...(closing
      ? [
          sql`UPDATE enquiry_suppliers SET follow_up_on = NULL, updated_at = now()
            WHERE enquiry_id = ${enquiryId}`,
        ]
      : []),
    eventQuery(enquiryId, {
      type: "status_change",
      fromStatus: str(current.status),
      toStatus: stage,
      note: [options.lostReason ? `Reason: ${options.lostReason}` : "", options.note ?? ""]
        .filter(Boolean)
        .join(" · "),
      actor,
      meta: { automatic: options.automatic === true },
    }),
  ]);
  return true;
}

/** Deleting hides the enquiry: it moves to the Deleted tab, keeps everything, and can be restored. */
export async function deleteEnquiry(db: Db, enquiryId: string, actor: string) {
  const rows = await db.query(sql`
    UPDATE enquiries SET deleted_at = now(), deleted_by = ${actor}, updated_at = now()
    WHERE id = ${enquiryId} AND deleted_at IS NULL RETURNING id`);
  if (rows.length === 0) return false;
  await db.query(eventQuery(enquiryId, { type: "deleted", note: "Enquiry deleted", actor }));
  return true;
}

export async function restoreEnquiry(db: Db, enquiryId: string, actor: string) {
  const rows = await db.query(sql`
    UPDATE enquiries SET deleted_at = NULL, deleted_by = '', updated_at = now()
    WHERE id = ${enquiryId} AND deleted_at IS NOT NULL RETURNING id`);
  if (rows.length === 0) return false;
  await db.query(eventQuery(enquiryId, { type: "restored", note: "Enquiry restored", actor }));
  return true;
}

export async function setOwner(
  db: Db,
  enquiryId: string,
  ownerId: string | undefined,
  actor: string,
) {
  const [user] = ownerId
    ? await db.query(sql`SELECT name FROM admin_users WHERE id = ${ownerId} AND active`)
    : [undefined];
  if (ownerId && !user) return false;
  await db.batch([
    sql`UPDATE enquiries SET owner_id = ${ownerId ?? null}, updated_at = now() WHERE id = ${enquiryId}`,
    eventQuery(enquiryId, {
      type: "owner",
      note: user ? `Owner: ${str(user.name)}` : "Owner removed",
      actor,
    }),
  ]);
  return true;
}

/**
 * Ticks or unticks a buyer step. Ticking "Quote sent" moves an open enquiry to Quoted to buyer and
 * sets the buyer follow-up, unless one is already set.
 */
export async function setBuyerStep(
  db: Db,
  enquiryId: string,
  step: BuyerStep,
  on: boolean,
  actor: string,
  now = new Date(),
) {
  const [row] = await db.query(
    sql`SELECT status, buyer_steps, buyer_follow_up_on FROM enquiries WHERE id = ${enquiryId}`,
  );
  if (!row) return false;
  const steps = new Set((row.buyer_steps as string[] | null) ?? []);
  if (steps.has(step) === on) return true;
  if (on) steps.add(step);
  else steps.delete(step);
  const queries: Query[] = [
    sql`UPDATE enquiries SET buyer_steps = ${[...steps]}::text[], updated_at = now() WHERE id = ${enquiryId}`,
    eventQuery(enquiryId, {
      type: "buyer_step",
      side: "buyer",
      note: `${on ? "" : "Unticked: "}${stepLabel(step)}`,
      actor,
      meta: { step, on },
    }),
  ];
  await db.batch(queries);
  if (step === "quote_sent" && on) {
    if (row.status === "registered" || row.status === "sourcing" || row.status === "quotes_in")
      await setStage(db, enquiryId, "quoted", actor, { automatic: true });
    if (!row.buyer_follow_up_on) {
      const { buyerFollowUpDays } = await getSettings(db);
      await setBuyerFollowUp(
        db,
        enquiryId,
        addDays(todayIso(now), buyerFollowUpDays),
        "No reply to the quote",
        actor,
        true,
      );
    }
  }
  return true;
}

const stepLabels: Record<string, string> = {
  acknowledged: "Acknowledged",
  requirement_confirmed: "Requirement confirmed",
  quote_sent: "Quote sent",
  negotiating: "Negotiating",
  po_received: "PO received",
};
const stepLabel = (step: string) => stepLabels[step] ?? step;

export async function setBuyerFollowUp(
  db: Db,
  enquiryId: string,
  on: string | undefined,
  reason: string,
  actor: string,
  automatic = false,
) {
  await db.batch([
    sql`UPDATE enquiries SET buyer_follow_up_on = ${on ?? null}, buyer_follow_up_reason = ${on ? reason : ""},
      updated_at = now() WHERE id = ${enquiryId}`,
    eventQuery(enquiryId, {
      type: "follow_up",
      side: "buyer",
      note: on
        ? `Buyer follow-up set for ${on}${reason ? ` · ${reason}` : ""}`
        : "Buyer follow-up cleared",
      actor,
      meta: { on: on ?? null, automatic },
    }),
  ]);
}

export async function updateRequirement(
  db: Db,
  enquiryId: string,
  changes: { deliverTo: string; neededBy: string },
) {
  await db.query(sql`
    UPDATE enquiries SET deliver_to = ${changes.deliverTo}, needed_by = ${changes.neededBy}, updated_at = now()
    WHERE id = ${enquiryId}`);
}

export async function updateCustomer(
  db: Db,
  enquiryId: string,
  customer: Customer,
  referrer: Referrer | undefined,
  thankReferrer: boolean,
) {
  await db.query(sql`
    UPDATE enquiries SET contact = contact || ${JSON.stringify(customer)}::jsonb,
      referrer = ${referrer ? JSON.stringify(referrer) : null}::jsonb,
      enquiry_type = ${referrer ? "reference" : "fresh"},
      thank_referrer = ${referrer ? thankReferrer : false}, updated_at = now()
    WHERE id = ${enquiryId}`);
}

/**
 * The buyer's order: each product won or lost (with a reason). The enquiry is won if at least one
 * product was ordered, otherwise lost. Follow-ups are cleared.
 */
export async function recordOutcome(
  db: Db,
  enquiryId: string,
  outcomes: { productId: string; won: boolean; reason: string }[],
  orderValue: number | undefined,
  actor: string,
) {
  const products = await db.query(
    sql`SELECT id, name FROM enquiry_products WHERE enquiry_id = ${enquiryId}`,
  );
  const known = new Map(products.map((p) => [String(p.id), str(p.name)]));
  const valid = outcomes.filter((o) => known.has(o.productId));
  if (valid.length === 0) return undefined;
  const won = valid.some((o) => o.won);
  const reasons = [
    ...new Set(
      valid
        .filter((o) => !o.won)
        .map((o) => o.reason)
        .filter(Boolean),
    ),
  ];
  await db.batch([
    ...valid.map(
      (o) => sql`
        UPDATE enquiry_products SET outcome = ${o.won ? "won" : "lost"}, lost_reason = ${o.won ? "" : o.reason}
        WHERE id = ${o.productId} AND enquiry_id = ${enquiryId}`,
    ),
    sql`UPDATE enquiries SET order_value = ${orderValue ?? null},
      buyer_steps = CASE WHEN ${won} AND NOT ('po_received' = ANY (buyer_steps))
        THEN array_append(buyer_steps, 'po_received') ELSE buyer_steps END
      WHERE id = ${enquiryId}`,
    eventQuery(enquiryId, {
      type: "outcome",
      side: "buyer",
      note: valid
        .map(
          (o) =>
            `${known.get(o.productId)}: ${o.won ? "won" : `lost${o.reason ? ` (${o.reason})` : ""}`}`,
        )
        .join(" · "),
      actor,
      meta: { orderValue: orderValue ?? null },
    }),
  ]);
  await setStage(db, enquiryId, won ? "won" : "lost", actor, {
    lostReason: won ? undefined : reasons.join(", "),
  });
  return won ? ("won" as const) : ("lost" as const);
}

/* ---------- Registering by hand ---------- */

export interface NewCrmEnquiry {
  type: EnquiryType;
  source: Source;
  customer: Customer;
  referrer?: Referrer;
  thankReferrer: boolean;
  deliverTo: string;
  neededBy: string;
  message: string;
  products: ProductInput[];
  ownerId?: string;
}

/** Registers an enquiry taken by phone, WhatsApp, email or in person, with the next code. */
export async function createEnquiry(
  db: Db,
  input: NewCrmEnquiry,
  actor: string,
  now = new Date(),
): Promise<{ id: string; reference: string }> {
  const year = referenceYear(now, CRM_TIME_ZONE);
  const contact = Object.fromEntries(Object.entries(input.customer).filter(([, v]) => v));
  const [row] = await db.query(sql`
    INSERT INTO enquiries (reference, submission_id, kind, family, contact, fields, lines, source,
      enquiry_type, referrer, thank_referrer, deliver_to, needed_by, owner_id, created_at, updated_at)
    VALUES (
      ${enquiryReferencePrefix} || '-' || ${year} || '-' || ${referenceSeriesDigit} ||
        lpad(nextval('enquiry_reference_seq')::text, ${referenceSequenceWidth}, '0'),
      ${`crm-${crypto.randomUUID()}`}, 'crm', 'crm', ${JSON.stringify(contact)}::jsonb,
      ${JSON.stringify(input.message ? { message: input.message } : {})}::jsonb, '[]'::jsonb,
      ${input.source}, ${input.type}, ${input.referrer ? JSON.stringify(input.referrer) : null}::jsonb,
      ${input.referrer ? input.thankReferrer : false}, ${input.deliverTo}, ${input.neededBy},
      ${input.ownerId ?? null}, ${now.toISOString()}, ${now.toISOString()})
    RETURNING id, reference`);
  const id = String(row!.id);
  const reference = str(row!.reference);
  await db.batch([
    ...input.products.map((p, position) => insertProduct(id, position, p)),
    eventQuery(id, {
      type: "registered",
      note: `Registered as a ${input.type === "reference" ? "reference" : "fresh"} enquiry · code ${reference} generated`,
      actor,
      meta: { source: input.source },
    }),
  ]);
  return { id, reference };
}

export { openStages };

/** Creates product rows for website enquiries that have none yet (a few hundred at a time). */
export async function ensureAllProducts(db: Db, catalog: CatalogLookup) {
  const rows = await db.query(sql`
    SELECT e.id FROM enquiries e
    WHERE NOT EXISTS (SELECT 1 FROM enquiry_products p WHERE p.enquiry_id = e.id)
      AND NOT EXISTS (SELECT 1 FROM enquiry_events v WHERE v.enquiry_id = e.id AND v.type = 'products_cleared')
      AND (jsonb_array_length(e.lines) > 0 OR e.product IS NOT NULL)
    ORDER BY e.id DESC LIMIT 300`);
  if (rows.length)
    await ensureProducts(
      db,
      rows.map((r) => String(r.id)),
      catalog,
    );
}

/** Active team members, for the owner filter and picker. */
export async function teamMembers(db: Db) {
  const rows = await db.query(sql`SELECT id, name FROM admin_users WHERE active ORDER BY name`);
  return rows.map((r) => ({ id: String(r.id), name: str(r.name) }));
}
