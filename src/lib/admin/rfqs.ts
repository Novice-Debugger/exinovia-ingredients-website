import type { Mailer } from "@/lib/mail/types";
import { sql, type Db, type Row } from "./db";
import type { ResolvedIngredient } from "./ingredient-match";
import { clean, formatKg, formatMoney, splitEmails } from "./supplier-values";
import type { IngredientTerms } from "./suppliers";
import { renderRfqEmail, type RfqCompany, type Sender } from "./rfq-email";

export { renderRfqEmail, rfqSubject, type RfqCompany, type Sender } from "./rfq-email";

/**
 * Requests for quotation (RFQs): one email per supplier, never with other suppliers' addresses,
 * then the replies and quotes recorded against each supplier. No Next.js imports, so it is tested
 * against PGlite with a fake mailer.
 */

export const RFQ_PREFIX = "EI-RFQ";
/** Most suppliers one request can go to, so a send finishes well within a server request. */
export const MAX_RFQ_RECIPIENTS = 100;

export const recipientStatuses = [
  { id: "queued", label: "Not sent yet" },
  { id: "sending", label: "Sending…" },
  { id: "sent", label: "Awaiting reply" },
  { id: "failed", label: "Not sent (error)" },
  { id: "replied", label: "Replied, no price yet" },
  { id: "quoted", label: "Quoted" },
  { id: "declined", label: "Cannot supply" },
] as const;
export type RecipientStatus = (typeof recipientStatuses)[number]["id"];
/** Statuses someone can record by hand after a supplier writes back. */
export const replyStatuses = ["sent", "replied", "quoted", "declined"] as const;

export interface RfqInput {
  ingredient: ResolvedIngredient;
  grade: string;
  quantity: string;
  deliveryTo: string;
  neededBy: string;
  message: string;
}

export interface Rfq extends RfqInput {
  id: string;
  ref: string;
  subject: string;
  status: "open" | "closed";
  createdBy: string;
  createdAt: Date;
  closedAt?: Date;
}

export interface RfqRecipient {
  id: string;
  supplierId?: string;
  supplierName: string;
  contactName: string;
  emails: string[];
  status: RecipientStatus;
  error: string;
  sentAt?: Date;
  repliedAt?: Date;
  quote: IngredientTerms;
  updatedBy: string;
  updatedAt: Date;
}

export interface RfqSummary extends Rfq {
  counts: Record<RecipientStatus, number> & { total: number };
}

/** A supplier as an RFQ needs it. */
export interface RfqSupplier {
  id: string;
  name: string;
  contactName: string;
  emails: string[];
  status: string;
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const num = (v: unknown) => (v === null || v === undefined || v === "" ? undefined : Number(v));
const date = (v: unknown) => (v ? new Date(v as string) : undefined);

const toRfq = (row: Row): Rfq => ({
  id: String(row.id),
  ref: str(row.ref),
  ingredient: {
    key: str(row.ingredient_key),
    slug: (row.product_slug as string | null) ?? undefined,
    name: str(row.ingredient_name),
  },
  grade: str(row.grade),
  quantity: str(row.quantity),
  deliveryTo: str(row.delivery_to),
  neededBy: str(row.needed_by),
  message: str(row.message),
  subject: str(row.subject),
  status: row.status === "closed" ? "closed" : "open",
  createdBy: str(row.created_by),
  createdAt: new Date(row.created_at as string),
  closedAt: date(row.closed_at),
});

const toRecipient = (row: Row): RfqRecipient => ({
  id: String(row.id),
  supplierId: row.supplier_id === null ? undefined : String(row.supplier_id),
  supplierName: str(row.supplier_name),
  contactName: str(row.contact_name),
  emails: (row.emails as string[] | null) ?? [],
  status: (recipientStatuses.find((s) => s.id === row.status)?.id ?? "queued") as RecipientStatus,
  error: str(row.error),
  sentAt: date(row.sent_at),
  repliedAt: date(row.replied_at),
  quote: {
    grade: str(row.quote_grade),
    price: num(row.quote_price),
    currency: str(row.quote_currency) || "INR",
    priceUnit: str(row.quote_unit) || "kg",
    moqKg: num(row.quote_moq_kg),
    leadTimeDays: num(row.quote_lead_days),
    notes: str(row.quote_notes),
  },
  updatedBy: str(row.updated_by),
  updatedAt: new Date(row.updated_at as string),
});

/* ---------- Form ---------- */

const line = (data: FormData, name: string, max = 200) => clean(data.get(name)).slice(0, max);
/** Free text that keeps its line breaks. */
const paragraph = (data: FormData, name: string, max = 3000) =>
  String(data.get(name) ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[^\S\n]+/g, " ").trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);

export function parseRfqForm(
  data: FormData,
  resolve: (name: string) => ResolvedIngredient | undefined,
): { input: RfqInput; error?: undefined } | { error: string; input?: undefined } {
  const ingredient = resolve(line(data, "ingredient"));
  if (!ingredient) return { error: "Enter the ingredient you need a price for." };
  return {
    input: {
      ingredient,
      grade: line(data, "grade", 200),
      quantity: line(data, "quantity", 120),
      deliveryTo: line(data, "deliveryTo", 160),
      neededBy: line(data, "neededBy", 120),
      message: paragraph(data, "message"),
    },
  };
}

/* ---------- Storage ---------- */

/** Suppliers by id, in the order given, with the addresses an RFQ goes to. */
export async function rfqSuppliers(db: Db, ids: string[]): Promise<RfqSupplier[]> {
  const wanted = [...new Set(ids.filter((id) => /^\d{1,18}$/.test(id)))];
  if (wanted.length === 0) return [];
  const rows = await db.query(
    sql`SELECT id, name, contact_name, email, extra_emails, status FROM suppliers WHERE id = ANY (${wanted}::bigint[])`,
  );
  const byId = new Map(
    rows.map((r) => [
      String(r.id),
      {
        id: String(r.id),
        name: str(r.name),
        contactName: str(r.contact_name),
        emails: [...new Set([str(r.email), ...splitEmails(str(r.extra_emails))].filter(Boolean))],
        status: str(r.status),
      },
    ]),
  );
  return wanted.flatMap((id) => byId.get(id) ?? []);
}

/** Saves the request and one recipient per supplier (all "not sent yet"). */
export async function createRfq(
  db: Db,
  input: RfqInput,
  suppliers: RfqSupplier[],
  actor: string,
  year: string,
): Promise<{ id: string; ref: string }> {
  const recipients = JSON.stringify(
    suppliers.map((s) => ({
      supplier_id: Number(s.id),
      supplier_name: s.name,
      contact_name: s.contactName,
      emails: s.emails,
    })),
  );
  const prefix = `${RFQ_PREFIX}-${year}-1`;
  const [row] = await db.query(sql`
    WITH n AS (SELECT nextval(pg_get_serial_sequence('rfqs', 'id')) AS id),
    r AS (
      INSERT INTO rfqs (id, ref, ingredient_key, product_slug, ingredient_name, grade, quantity,
        delivery_to, needed_by, message, subject, created_by)
      SELECT n.id, ${prefix} || lpad(n.id::text, 4, '0'), ${input.ingredient.key},
        ${input.ingredient.slug ?? null}, ${input.ingredient.name}, ${input.grade}, ${input.quantity},
        ${input.deliveryTo}, ${input.neededBy}, ${input.message},
        ${`Request for quotation: ${input.ingredient.name} [`} || ${prefix} || lpad(n.id::text, 4, '0') || ']',
        ${actor}
      FROM n
      RETURNING id, ref
    ),
    rec AS (
      INSERT INTO rfq_recipients (rfq_id, supplier_id, supplier_name, contact_name, emails)
      SELECT r.id, x.supplier_id, x.supplier_name, x.contact_name, x.emails
      FROM r, jsonb_to_recordset(${recipients}::jsonb)
        AS x(supplier_id BIGINT, supplier_name TEXT, contact_name TEXT, emails TEXT[])
    )
    SELECT id, ref FROM r`);
  return { id: String(row!.id), ref: str(row!.ref) };
}

export async function getRfq(
  db: Db,
  id: string,
): Promise<(Rfq & { recipients: RfqRecipient[] }) | undefined> {
  if (!/^\d{1,18}$/.test(id)) return undefined;
  const [row] = await db.query(sql`SELECT * FROM rfqs WHERE id = ${id}`);
  if (!row) return undefined;
  const recipients = await db.query(sql`
    SELECT * FROM rfq_recipients WHERE rfq_id = ${id}
    ORDER BY CASE status WHEN 'quoted' THEN 0 WHEN 'replied' THEN 1 WHEN 'sent' THEN 2
      WHEN 'failed' THEN 3 WHEN 'queued' THEN 4 ELSE 5 END,
      quote_price NULLS LAST, lower(supplier_name)`);
  return { ...toRfq(row), recipients: recipients.map(toRecipient) };
}

const countsQuery = sql`
  SELECT rfq_id, status, count(*)::int AS n FROM rfq_recipients GROUP BY rfq_id, status`;

function emptyCounts(): RfqSummary["counts"] {
  return {
    queued: 0,
    sending: 0,
    sent: 0,
    failed: 0,
    replied: 0,
    quoted: 0,
    declined: 0,
    total: 0,
  };
}

export async function listRfqs(
  db: Db,
  options: { supplierId?: string; limit?: number } = {},
): Promise<RfqSummary[]> {
  const rows = await db.query(
    options.supplierId
      ? sql`SELECT * FROM rfqs WHERE id IN (SELECT rfq_id FROM rfq_recipients WHERE supplier_id = ${options.supplierId})
          ORDER BY created_at DESC LIMIT ${options.limit ?? 200}`
      : sql`SELECT * FROM rfqs ORDER BY created_at DESC LIMIT ${options.limit ?? 200}`,
  );
  if (rows.length === 0) return [];
  const counts = new Map<string, RfqSummary["counts"]>();
  for (const r of await db.query(countsQuery)) {
    const c = counts.get(String(r.rfq_id)) ?? emptyCounts();
    c[str(r.status) as RecipientStatus] = Number(r.n);
    c.total += Number(r.n);
    counts.set(String(r.rfq_id), c);
  }
  return rows.map((r) => ({ ...toRfq(r), counts: counts.get(String(r.id)) ?? emptyCounts() }));
}

export async function setRfqClosed(db: Db, id: string, closed: boolean) {
  await db.query(
    sql`UPDATE rfqs SET status = ${closed ? "closed" : "open"}, closed_at = ${closed ? new Date() : null} WHERE id = ${id}`,
  );
}

/** Records what a supplier replied. Returns false if the recipient is not part of this RFQ. */
export async function recordReply(
  db: Db,
  rfqId: string,
  recipientId: string,
  status: (typeof replyStatuses)[number],
  quote: IngredientTerms,
  actor: string,
): Promise<boolean> {
  const rows = await db.query(sql`
    UPDATE rfq_recipients SET status = ${status},
      replied_at = CASE WHEN ${status} = 'sent' THEN NULL ELSE coalesce(replied_at, now()) END,
      quote_grade = ${quote.grade}, quote_price = ${quote.price ?? null},
      quote_currency = ${quote.currency}, quote_unit = ${quote.priceUnit},
      quote_moq_kg = ${quote.moqKg ?? null}, quote_lead_days = ${quote.leadTimeDays ?? null},
      quote_notes = ${quote.notes}, updated_by = ${actor}, updated_at = now()
    WHERE id = ${recipientId} AND rfq_id = ${rfqId} AND status <> 'queued' AND status <> 'failed'
    RETURNING id`);
  return rows.length > 0;
}

/* ---------- Sending ---------- */

export interface SendOptions {
  mailer: Mailer;
  from: string;
  replyTo: string;
  sender: Sender;
  company: RfqCompany;
  /** Parallel sends; SMTP servers dislike many at once. */
  concurrency?: number;
}

/**
 * Sends the RFQ to every recipient not sent yet (including earlier failures): one email per
 * supplier, addressed to that supplier only. Each result is saved as soon as it is known, so a
 * send that stops halfway can be resumed without emailing anyone twice.
 */
export async function sendRfq(
  db: Db,
  rfqId: string,
  options: SendOptions,
): Promise<{ sent: number; failed: number }> {
  const rfq = await getRfq(db, rfqId);
  if (!rfq) return { sent: 0, failed: 0 };
  // Claim the pending recipients so two clicks cannot send twice.
  const claimed = (
    await db.query(sql`
      UPDATE rfq_recipients SET status = 'sending', updated_at = now()
      WHERE rfq_id = ${rfqId} AND status IN ('queued', 'failed') RETURNING *`)
  ).map(toRecipient);
  let sent = 0;
  let failed = 0;
  const queue = [...claimed];
  const worker = async () => {
    for (let recipient = queue.shift(); recipient; recipient = queue.shift()) {
      try {
        if (recipient.emails.length === 0) throw new Error("This supplier has no email address.");
        const email = renderRfqEmail(rfq, recipient, options.sender, options.company);
        await options.mailer.send({
          to: recipient.emails,
          from: options.from,
          replyTo: options.replyTo,
          ...email,
        });
        await db.query(sql`
          UPDATE rfq_recipients SET status = 'sent', error = '', sent_at = now(), updated_at = now()
          WHERE id = ${recipient.id}`);
        sent++;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await db.query(sql`
          UPDATE rfq_recipients SET status = 'failed', error = ${message.slice(0, 300)}, updated_at = now()
          WHERE id = ${recipient.id}`);
        failed++;
      }
    }
  };
  await Promise.all(Array.from({ length: options.concurrency ?? 3 }, worker));
  return { sent, failed };
}

/** A recipient left "sending" by a send that was cut off goes back to "not sent yet". */
export async function releaseStuckRecipients(db: Db, rfqId: string, olderThanMinutes = 5) {
  await db.query(sql`
    UPDATE rfq_recipients SET status = 'queued', updated_at = now()
    WHERE rfq_id = ${rfqId} AND status = 'sending'
      AND updated_at < now() - make_interval(mins => ${olderThanMinutes})`);
}

/** One line describing a recorded quote, e.g. "₹1,450 per kg · MOQ 25 kg · 7 days". */
export function describeQuote(quote: IngredientTerms) {
  return [
    quote.grade,
    formatMoney(quote.price, quote.currency, quote.priceUnit),
    quote.moqKg !== undefined ? `MOQ ${formatKg(quote.moqKg)}` : "",
    quote.leadTimeDays !== undefined
      ? `${quote.leadTimeDays} day${quote.leadTimeDays === 1 ? "" : "s"}`
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
