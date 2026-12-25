import { joinSql, fragment, sql, type Db, type Query, type Row } from "@/lib/admin/db";
import { addDays, todayIso } from "./dates";
import { eventQuery, validId } from "./enquiries";
import {
  priceFromMargin,
  quotationNumber,
  quotationTotals,
  type QuoteLine,
} from "./quotation-math";
import { getSettings } from "./settings";

/**
 * Quotations to buyers, built from the supplier prices on an enquiry. Each has a number
 * (EI-QT-0013); products priced later go into a revision of the same number (EI-QT-0013-R1),
 * which replaces the earlier one. Costs, margins and supplier names are internal: the customer's
 * copy (PDF and email) shows only the items, quantities, rates and GST.
 */

export const quotationStatuses = [
  { id: "draft", label: "Draft" },
  { id: "sent", label: "Sent" },
  { id: "accepted", label: "Accepted" },
  { id: "expired", label: "Expired" },
  { id: "revised", label: "Revised" },
  { id: "withdrawn", label: "Withdrawn" },
] as const;
export type QuotationStatus = (typeof quotationStatuses)[number]["id"];
export const quotationTone: Record<QuotationStatus, "grey" | "teal" | "green" | "red"> = {
  draft: "grey",
  sent: "teal",
  accepted: "green",
  expired: "red",
  revised: "grey",
  withdrawn: "grey",
};
export const quotationStatusLabel = (id: string) =>
  quotationStatuses.find((s) => s.id === id)?.label ?? id;

export interface QuotationLine extends QuoteLine {
  id: string;
  position: number;
  productId?: string;
  quoteId?: string;
  supplierId?: string;
  supplierName?: string;
  cost?: number;
  costCurrency: string;
  costUnit: string;
  marginPct?: number;
}

export interface QuotationCustomer {
  name: string;
  organisation: string;
  email: string;
  phone: string;
  deliverTo: string;
}

export interface Quotation {
  id: string;
  number: number;
  revision: number;
  code: string;
  enquiryId: string;
  enquiryReference: string;
  status: QuotationStatus;
  /** Sent quotations past their validity show as expired. */
  displayStatus: QuotationStatus;
  customer: QuotationCustomer;
  validUntil?: string;
  terms: string;
  notes: string;
  createdBy: string;
  createdAt: Date;
  sentAt?: Date;
  sentTo: string[];
  sentBy: string;
  lines: QuotationLine[];
  totals: ReturnType<typeof quotationTotals>;
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const num = (v: unknown) => (v === null || v === undefined || v === "" ? undefined : Number(v));
const optId = (v: unknown) => (v === null || v === undefined ? undefined : String(v));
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

const toLine = (row: Row): QuotationLine => ({
  id: String(row.id),
  position: Number(row.position ?? 0),
  kind: row.kind === "charge" ? "charge" : "product",
  productId: optId(row.product_id),
  quoteId: optId(row.quote_id),
  supplierId: optId(row.supplier_id),
  supplierName: (row.supplier_name as string | null) ?? undefined,
  description: str(row.description),
  details: str(row.details),
  quantity: num(row.quantity),
  unit: str(row.unit) || "kg",
  cost: num(row.cost),
  costCurrency: str(row.cost_currency) || "INR",
  costUnit: str(row.cost_unit) || "kg",
  marginPct: num(row.margin_pct),
  price: num(row.price),
  gstPct: Number(row.gst_pct ?? 18),
});

function displayStatus(
  status: string,
  validUntil: string | undefined,
  today: string,
): QuotationStatus {
  if (status === "sent" && validUntil && validUntil < today) return "expired";
  return (quotationStatuses.some((s) => s.id === status) ? status : "draft") as QuotationStatus;
}

function toQuotation(row: Row, lines: QuotationLine[], today: string): Quotation {
  const validUntil = isoDate(row.valid_until_text ?? row.valid_until);
  const status = (str(row.status) || "draft") as QuotationStatus;
  return {
    id: String(row.id),
    number: Number(row.number),
    revision: Number(row.revision ?? 0),
    code: quotationNumber(Number(row.number), Number(row.revision ?? 0)),
    enquiryId: String(row.enquiry_id),
    enquiryReference: str(row.enquiry_reference),
    status,
    displayStatus: displayStatus(status, validUntil, today),
    customer: {
      name: "",
      organisation: "",
      email: "",
      phone: "",
      deliverTo: "",
      ...json(row.customer, {}),
    },
    validUntil,
    terms: str(row.terms),
    notes: str(row.notes),
    createdBy: str(row.created_by),
    createdAt: new Date(row.created_at as string),
    sentAt: row.sent_at ? new Date(row.sent_at as string) : undefined,
    sentTo: (row.sent_to as string[] | null) ?? [],
    sentBy: str(row.sent_by),
    lines,
    totals: quotationTotals(lines),
  };
}

/* ---------- Reading ---------- */

export async function getQuotation(
  db: Db,
  id: string,
  now = new Date(),
): Promise<Quotation | undefined> {
  if (!validId(id)) return undefined;
  const [row] = await db.query(sql`
    SELECT q.*, q.valid_until::text AS valid_until_text, e.reference AS enquiry_reference
    FROM quotations q JOIN enquiries e ON e.id = q.enquiry_id WHERE q.id = ${id}`);
  if (!row) return undefined;
  const lines = await db.query(sql`
    SELECT l.*, s.name AS supplier_name FROM quotation_lines l LEFT JOIN suppliers s ON s.id = l.supplier_id
    WHERE l.quotation_id = ${id} ORDER BY l.position, l.id`);
  return toQuotation(row, lines.map(toLine), todayIso(now));
}

export interface QuotationSummary {
  id: string;
  code: string;
  enquiryReference: string;
  customer: QuotationCustomer;
  items: string;
  total: number;
  validUntil?: string;
  status: QuotationStatus;
  displayStatus: QuotationStatus;
  createdAt: Date;
}

export async function listQuotations(
  db: Db,
  filter: { status?: QuotationStatus; query?: string; enquiryId?: string; limit?: number } = {},
  now = new Date(),
): Promise<{ rows: QuotationSummary[]; counts: Record<string, number> }> {
  const today = todayIso(now);
  const parts: Query[] = [sql`TRUE`];
  if (filter.enquiryId) parts.push(sql`q.enquiry_id = ${filter.enquiryId}`);
  if (filter.status === "expired") parts.push(sql`q.status = 'sent' AND q.valid_until < ${today}`);
  else if (filter.status === "sent")
    parts.push(sql`q.status = 'sent' AND (q.valid_until IS NULL OR q.valid_until >= ${today})`);
  else if (filter.status) parts.push(sql`q.status = ${filter.status}`);
  if (filter.query) {
    const like = `%${filter.query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    parts.push(sql`(e.reference ILIKE ${like} OR q.customer->>'name' ILIKE ${like}
      OR q.customer->>'organisation' ILIKE ${like} OR ('EI-QT-' || lpad(q.number::text, 4, '0')) ILIKE ${like})`);
  }
  const where = joinSql(parts, " AND ");
  const [rows, counts] = await Promise.all([
    db.query(sql`
      SELECT q.*, q.valid_until::text AS valid_until_text, e.reference AS enquiry_reference,
        (SELECT string_agg(l.description || coalesce(' · ' || trim(to_char(l.quantity, 'FM999999990.###')) || ' ' || l.unit, ''), ' · ' ORDER BY l.position)
          FROM quotation_lines l WHERE l.quotation_id = q.id AND l.kind = 'product') AS items,
        (SELECT coalesce(json_agg(json_build_object('kind', l.kind, 'quantity', l.quantity, 'price', l.price, 'gst_pct', l.gst_pct)), '[]'::json)
          FROM quotation_lines l WHERE l.quotation_id = q.id) AS line_totals
      FROM quotations q JOIN enquiries e ON e.id = q.enquiry_id
      WHERE ${fragment(where)} ORDER BY q.number DESC, q.revision DESC LIMIT ${Math.min(filter.limit ?? 100, 500)}`),
    db.query(sql`
      SELECT CASE WHEN status = 'sent' AND valid_until < ${today} THEN 'expired' ELSE status END AS s, count(*)::int AS n
      FROM quotations GROUP BY 1`),
  ]);
  const countMap: Record<string, number> = { all: 0 };
  for (const c of counts) {
    countMap[str(c.s)] = Number(c.n);
    countMap.all! += Number(c.n);
  }
  return {
    rows: rows.map((row) => {
      const lines = json<{ kind: string; quantity: unknown; price: unknown; gst_pct: unknown }[]>(
        row.line_totals,
        [],
      ).map(
        (l) =>
          ({
            kind: l.kind === "charge" ? "charge" : "product",
            description: "",
            details: "",
            quantity: num(l.quantity),
            unit: "",
            price: num(l.price),
            gstPct: Number(l.gst_pct ?? 0),
          }) satisfies QuoteLine,
      );
      const validUntil = isoDate(row.valid_until_text);
      const status = (str(row.status) || "draft") as QuotationStatus;
      return {
        id: String(row.id),
        code: quotationNumber(Number(row.number), Number(row.revision ?? 0)),
        enquiryReference: str(row.enquiry_reference),
        customer: {
          name: "",
          organisation: "",
          email: "",
          phone: "",
          deliverTo: "",
          ...json(row.customer, {}),
        },
        items: str(row.items),
        total: quotationTotals(lines).total,
        validUntil,
        status,
        displayStatus: displayStatus(status, validUntil, today),
        createdAt: new Date(row.created_at as string),
      };
    }),
    counts: countMap,
  };
}

/* ---------- Building from the enquiry ---------- */

interface PricedProduct {
  productId: string;
  name: string;
  grade: string;
  cas: string;
  quantity?: number;
  unit: string;
  quoteId?: string;
  supplierId?: string;
  cost?: number;
  costCurrency: string;
  costUnit: string;
}

/** Each open product with its chosen price (or else the lowest quoted price in rupees). */
async function pricedProducts(db: Db, enquiryId: string): Promise<PricedProduct[]> {
  const rows = await db.query(sql`
    SELECT p.id, p.name, p.grade, p.cas, p.quantity, p.unit, b.id AS quote_id, b.supplier_id, b.price,
      b.currency, b.price_unit
    FROM enquiry_products p
    LEFT JOIN LATERAL (
      SELECT q.* FROM enquiry_quotes q
      WHERE q.product_id = p.id AND q.status = 'quoted' AND q.price IS NOT NULL
      ORDER BY q.selected DESC, (q.currency = 'INR') DESC, q.price ASC LIMIT 1
    ) b ON TRUE
    WHERE p.enquiry_id = ${enquiryId} AND p.outcome <> 'lost'
    ORDER BY p.position, p.id`);
  return rows.map((r) => ({
    productId: String(r.id),
    name: str(r.name),
    grade: str(r.grade),
    cas: str(r.cas),
    quantity: num(r.quantity),
    unit: str(r.unit) || "kg",
    quoteId: optId(r.quote_id),
    supplierId: optId(r.supplier_id),
    cost: num(r.price),
    costCurrency: str(r.currency) || "INR",
    costUnit: str(r.price_unit) || "kg",
  }));
}

const detailsOf = (p: { grade: string; cas: string }) =>
  [p.grade, p.cas ? `CAS ${p.cas}` : "", "COA provided"].filter(Boolean).join(" · ");

function lineFrom(p: PricedProduct, marginPct: number, gstPct: number) {
  const usable = p.cost !== undefined && p.costCurrency === "INR";
  return {
    kind: "product" as const,
    productId: p.productId,
    quoteId: p.quoteId,
    supplierId: p.supplierId,
    description: p.name,
    details: detailsOf(p),
    quantity: p.quantity,
    unit: p.unit,
    cost: p.cost,
    costCurrency: p.costCurrency,
    costUnit: p.costUnit,
    marginPct: usable ? marginPct : undefined,
    price: usable ? priceFromMargin(p.cost!, marginPct) : undefined,
    gstPct,
  };
}

type NewLine = Omit<QuotationLine, "id" | "position" | "supplierName">;

const insertLine = (quotationId: string, position: number, l: NewLine) => sql`
  INSERT INTO quotation_lines (quotation_id, position, kind, product_id, quote_id, supplier_id, description,
    details, quantity, unit, cost, cost_currency, cost_unit, margin_pct, price, gst_pct)
  VALUES (${quotationId}, ${position}, ${l.kind}, ${l.productId ?? null}, ${l.quoteId ?? null}, ${l.supplierId ?? null},
    ${l.description}, ${l.details}, ${l.quantity ?? null}, ${l.unit}, ${l.cost ?? null}, ${l.costCurrency},
    ${l.costUnit}, ${l.marginPct ?? null}, ${l.price ?? null}, ${l.gstPct})`;

/** The enquiry's current quotation: the latest revision of its latest number that is not withdrawn. */
export async function currentQuotation(db: Db, enquiryId: string) {
  const [row] = await db.query(sql`
    SELECT id, status FROM quotations WHERE enquiry_id = ${enquiryId} AND status NOT IN ('withdrawn', 'revised')
    ORDER BY number DESC, revision DESC LIMIT 1`);
  return row ? { id: String(row.id), status: str(row.status) as QuotationStatus } : undefined;
}

/**
 * A new draft for the enquiry, or, when a quotation was already sent, its next revision with any
 * products priced since then added. An open draft is returned as it is.
 */
export async function startQuotation(db: Db, enquiryId: string, actor: string, now = new Date()) {
  const current = await currentQuotation(db, enquiryId);
  if (current?.status === "draft") return { id: current.id, created: false };
  if (current && (current.status === "sent" || current.status === "accepted"))
    return { id: await reviseQuotation(db, current.id, actor, now), created: true };
  const settings = await getSettings(db);
  const [enquiry] = await db.query(
    sql`SELECT contact, deliver_to FROM enquiries WHERE id = ${enquiryId}`,
  );
  if (!enquiry) return undefined;
  const contact = json<Record<string, string>>(enquiry.contact, {});
  const customer: QuotationCustomer = {
    name: contact.name ?? "",
    organisation: contact.organisation ?? "",
    email: contact.email ?? "",
    phone: contact.phone ?? "",
    deliverTo: str(enquiry.deliver_to),
  };
  const products = await pricedProducts(db, enquiryId);
  const [row] = await db.query(sql`
    INSERT INTO quotations (number, revision, enquiry_id, customer, valid_until, terms, created_by)
    VALUES (nextval('quotation_number_seq'), 0, ${enquiryId}, ${JSON.stringify(customer)}::jsonb,
      ${addDays(todayIso(now), settings.quoteValidDays)}, ${settings.quoteTerms}, ${actor})
    RETURNING id, number`);
  const id = String(row!.id);
  await db.batch([
    ...products.map((p, i) =>
      insertLine(id, i, lineFrom(p, settings.defaultMarginPct, settings.defaultGstPct)),
    ),
    eventQuery(enquiryId, {
      type: "quotation",
      side: "buyer",
      note: `Quotation ${quotationNumber(Number(row!.number), 0)} drafted`,
      actor,
      meta: { quotationId: id },
    }),
  ]);
  return { id, created: true };
}

/** The next revision (R1, R2…) of a sent quotation: same lines, plus products priced since. */
export async function reviseQuotation(
  db: Db,
  quotationId: string,
  actor: string,
  now = new Date(),
) {
  const quotation = await getQuotation(db, quotationId, now);
  if (!quotation) throw new Error("Quotation not found.");
  const settings = await getSettings(db);
  const [latest] = await db.query(
    sql`SELECT max(revision) AS r FROM quotations WHERE number = ${quotation.number}`,
  );
  const revision = Number(latest?.r ?? 0) + 1;
  const products = await pricedProducts(db, quotation.enquiryId);
  const covered = new Set(quotation.lines.map((l) => l.productId).filter(Boolean));
  const added = products.filter((p) => !covered.has(p.productId));
  const [row] = await db.query(sql`
    INSERT INTO quotations (number, revision, enquiry_id, customer, valid_until, terms, notes, created_by)
    VALUES (${quotation.number}, ${revision}, ${quotation.enquiryId}, ${JSON.stringify(quotation.customer)}::jsonb,
      ${addDays(todayIso(now), settings.quoteValidDays)}, ${quotation.terms}, ${quotation.notes}, ${actor})
    RETURNING id`);
  const id = String(row!.id);
  const products_ = quotation.lines.filter((l) => l.kind === "product");
  const charges = quotation.lines.filter((l) => l.kind === "charge");
  const lines: NewLine[] = [
    ...products_,
    ...added.map((p) => lineFrom(p, settings.defaultMarginPct, settings.defaultGstPct)),
    ...charges,
  ];
  await db.batch([
    ...lines.map((l, i) => insertLine(id, i, l)),
    eventQuery(quotation.enquiryId, {
      type: "quotation",
      side: "buyer",
      note: `Revision ${quotationNumber(quotation.number, revision)} drafted${added.length ? ` with ${added.map((p) => p.name).join(", ")} added` : ""}`,
      actor,
      meta: { quotationId: id, revisionOf: quotationId },
    }),
  ]);
  return id;
}

/* ---------- Editing a draft ---------- */

export interface LineInput {
  id?: string;
  kind: "product" | "charge";
  description: string;
  details: string;
  quantity?: number;
  unit: string;
  marginPct?: number;
  price?: number;
  gstPct: number;
}

/**
 * Saves the draft's details and lines as edited. Product lines keep their link to the enquiry
 * product and supplier price; removed lines are deleted; new lines are charges.
 */
export async function saveDraft(
  db: Db,
  quotationId: string,
  changes: {
    customer: QuotationCustomer;
    validUntil?: string;
    terms: string;
    notes: string;
    lines: LineInput[];
  },
) {
  const [row] = await db.query(sql`SELECT status FROM quotations WHERE id = ${quotationId}`);
  if (!row) return "missing" as const;
  if (row.status !== "draft") return "locked" as const;
  const existing = await db.query(
    sql`SELECT * FROM quotation_lines WHERE quotation_id = ${quotationId}`,
  );
  const byId = new Map(existing.map((l) => [String(l.id), toLine(l)]));
  const keep = changes.lines.filter((l) => l.id && byId.has(l.id));
  const queries: Query[] = [
    sql`UPDATE quotations SET customer = ${JSON.stringify(changes.customer)}::jsonb, valid_until = ${changes.validUntil ?? null},
      terms = ${changes.terms}, notes = ${changes.notes}, updated_at = now() WHERE id = ${quotationId}`,
    sql`DELETE FROM quotation_lines WHERE quotation_id = ${quotationId}
      AND NOT (id = ANY (${keep.map((l) => l.id!)}::bigint[]))`,
  ];
  changes.lines.forEach((l, position) => {
    if (l.id && byId.has(l.id))
      queries.push(sql`
        UPDATE quotation_lines SET position = ${position}, description = ${l.description}, details = ${l.details},
          quantity = ${l.quantity ?? null}, unit = ${l.unit}, margin_pct = ${l.marginPct ?? null},
          price = ${l.price ?? null}, gst_pct = ${l.gstPct}
        WHERE id = ${l.id} AND quotation_id = ${quotationId}`);
    else
      queries.push(
        insertLine(quotationId, position, {
          kind: "charge",
          description: l.description,
          details: l.details,
          quantity: l.quantity,
          unit: l.unit,
          costCurrency: "INR",
          costUnit: l.unit,
          price: l.price,
          gstPct: l.gstPct,
        }),
      );
  });
  await db.batch(queries);
  return "saved" as const;
}

export async function deleteDraft(db: Db, quotationId: string, actor: string) {
  const quotation = await getQuotation(db, quotationId);
  if (!quotation || quotation.status !== "draft") return false;
  await db.batch([
    sql`DELETE FROM quotations WHERE id = ${quotationId}`,
    eventQuery(quotation.enquiryId, {
      type: "quotation",
      side: "buyer",
      note: `Draft ${quotation.code} deleted`,
      actor,
    }),
  ]);
  return true;
}

/** Problems that stop a draft being sent, in plain words. */
export function sendProblems(q: Quotation): string[] {
  const problems: string[] = [];
  if (q.lines.filter((l) => l.kind === "product").length === 0)
    problems.push("Add at least one product.");
  for (const l of q.lines)
    if (l.price === undefined || l.price <= 0)
      problems.push(`Enter a price for ${l.description || "every line"}.`);
  if (!q.customer.email) problems.push("Add the customer's email address.");
  return problems;
}

/**
 * The quotation went to the customer: it is marked sent, an earlier revision is marked revised,
 * and the buyer step "Quote sent" is ticked (which moves the enquiry to Quoted to buyer and sets
 * the buyer follow-up).
 */
export async function markQuotationSent(
  db: Db,
  quotationId: string,
  sent: { to: string[]; emailId?: string; actor: string },
) {
  const q = await getQuotation(db, quotationId);
  if (!q) return;
  await db.batch([
    sql`UPDATE quotations SET status = 'sent', sent_at = now(), sent_to = ${sent.to}::text[], sent_by = ${sent.actor},
      email_id = ${sent.emailId ?? null}, updated_at = now() WHERE id = ${quotationId}`,
    sql`UPDATE quotations SET status = 'revised', updated_at = now()
      WHERE number = ${q.number} AND revision < ${q.revision} AND status IN ('sent', 'draft')`,
    eventQuery(q.enquiryId, {
      type: "quotation",
      side: "buyer",
      note: `Quotation ${q.code} sent to ${sent.to.join(", ")}`,
      actor: sent.actor,
      meta: { quotationId, total: q.totals.total },
    }),
  ]);
}

/** When the buyer orders, their current sent quotation counts as accepted. */
export async function acceptCurrentQuotation(db: Db, enquiryId: string) {
  await db.query(sql`
    UPDATE quotations SET status = 'accepted', updated_at = now()
    WHERE id = (SELECT id FROM quotations WHERE enquiry_id = ${enquiryId} AND status = 'sent'
      ORDER BY number DESC, revision DESC LIMIT 1)`);
}

export async function withdrawQuotation(db: Db, quotationId: string, actor: string) {
  const q = await getQuotation(db, quotationId);
  if (!q || q.status === "draft") return false;
  await db.batch([
    sql`UPDATE quotations SET status = 'withdrawn', updated_at = now() WHERE id = ${quotationId}`,
    eventQuery(q.enquiryId, {
      type: "quotation",
      side: "buyer",
      note: `Quotation ${q.code} withdrawn`,
      actor,
    }),
  ]);
  return true;
}
