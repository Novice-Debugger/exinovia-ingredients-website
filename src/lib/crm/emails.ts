import { fragment, joinSql, sql, type Db, type Query, type Row } from "@/lib/admin/db";
import { contactByEmail } from "./contacts";
import { keepableHtml, saveEmailHtml } from "./email-html";
import { splitThread, type ParsedMessage } from "./mail/parse";
import type { EnquiryReading, ForwardInfo, Reader, SupplierReading } from "./reader";
import { findForward, findReferences, isAutomated, readCompany, readSenderKind } from "./reader";
import { eventQuery, validId } from "./enquiries";
import type { ClaudeReading } from "./claude";
import type { CrmSettings } from "./settings";

/**
 * Emails in the CRM: stored as plain text, sorted on arrival (rule-based, no AI):
 *   1. automated mail (newsletters, no-reply, out of office) is set aside;
 *   2. an enquiry reference in the subject (or a reply in a known thread) links the email to that
 *      enquiry: on the supplier side when the sender is a supplier, otherwise the buyer side;
 *      a reply clears that party's follow-up;
 *   3. other supplier emails go to the supplier;
 *   4. emails that read like an enquiry become potential enquiries (no code until registered);
 *   5. everything else stays unsorted.
 */

export type EmailCategory =
  "potential" | "enquiry" | "supplier" | "customer" | "unsorted" | "ignored";

export interface EmailReading {
  enquiry?: EnquiryReading;
  forward?: ForwardInfo;
  prices?: SupplierReading;
  company?: ReturnType<typeof readCompany>;
  /** Who the enquiry is from: the original sender of a forwarded email, else the sender. */
  contact?: { name: string; email: string };
  automated?: boolean;
  supplierSuggestion?: boolean;
  priceList?: { name: string; cas: string; price?: number; unit: string }[];
  /** Who the scan thinks a new sender is: a buyer (enquiry), a supplier or a manufacturer. */
  senderKind?: SenderKind;
  /** Claude capture: what Claude read, or why it could not. */
  claude?: ClaudeReading;
  claudeError?: string;
  claudeTries?: number;
  claudeClaim?: string;
}

export type SenderKind = "buyer" | "supplier" | "manufacturer";

export interface EmailAttachmentInfo {
  name: string;
  type: string;
  size: number;
}

/** Who a conversation is with, as marked by the team. */
export type MailParty = "buyer" | "supplier" | "manufacturer";
export const mailParties: MailParty[] = ["buyer", "supplier", "manufacturer"];

export interface CrmEmail {
  id: string;
  /** Marked by the team: the conversation is with a buyer, supplier or manufacturer. */
  party?: MailParty;
  accountId?: string;
  mailbox: string;
  origin: "gmail" | "upload" | "paste" | "crm";
  externalId?: string;
  threadKey: string;
  messageId: string;
  inReplyTo: string;
  direction: "in" | "out";
  status: "received" | "draft" | "sending" | "sent" | "failed";
  fromName: string;
  fromEmail: string;
  to: string[];
  cc: string[];
  subject: string;
  body: string;
  sentAt: Date;
  attachments: EmailAttachmentInfo[];
  category: EmailCategory;
  enquiryId?: string;
  enquiryReference?: string;
  supplierId?: string;
  supplierName?: string;
  customerId?: string;
  customerName?: string;
  reading: EmailReading;
  captureId?: string;
  error: string;
  handledBy: string;
  handledAt?: Date;
  createdBy: string;
  flagged: boolean;
  unread: boolean;
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const optId = (v: unknown) => (v === null || v === undefined ? undefined : String(v));
const json = <T>(v: unknown, fallback: T): T =>
  v === null || v === undefined
    ? fallback
    : typeof v === "string"
      ? (JSON.parse(v) as T)
      : (v as T);

const toEmail = (row: Row): CrmEmail => ({
  id: String(row.id),
  party: mailParties.includes(row.party as MailParty) ? (row.party as MailParty) : undefined,
  accountId: optId(row.account_id),
  mailbox: str(row.mailbox),
  origin: (str(row.origin) || "upload") as CrmEmail["origin"],
  externalId: optId(row.external_id),
  threadKey: str(row.thread_key),
  messageId: str(row.message_id),
  inReplyTo: str(row.in_reply_to),
  direction: row.direction === "out" ? "out" : "in",
  status: (str(row.status) || "received") as CrmEmail["status"],
  fromName: str(row.from_name),
  fromEmail: str(row.from_email),
  to: (row.to_addrs as string[] | null) ?? [],
  cc: (row.cc_addrs as string[] | null) ?? [],
  subject: str(row.subject),
  body: str(row.body),
  sentAt: new Date((row.sent_at ?? row.created_at) as string),
  attachments: json(row.attachments, []),
  category: (str(row.category) || "unsorted") as EmailCategory,
  enquiryId: optId(row.enquiry_id),
  enquiryReference: (row.enquiry_reference as string | null) ?? undefined,
  supplierId: optId(row.supplier_id),
  supplierName: (row.supplier_name as string | null) ?? undefined,
  customerId: optId(row.customer_id),
  customerName: (row.customer_name as string | null) ?? undefined,
  reading: json(row.reading, {}),
  captureId: (row.capture_id as string | null) ?? undefined,
  error: str(row.error),
  handledBy: str(row.handled_by),
  handledAt: row.handled_at ? new Date(row.handled_at as string) : undefined,
  createdBy: str(row.created_by),
  flagged: row.flagged === true,
  unread: row.unread === true,
});

const emailColumns = sql`
  m.*, e.reference AS enquiry_reference, s.name AS supplier_name,
  coalesce(nullif(c.organisation, ''), nullif(c.name, ''), c.email) AS customer_name`;
const emailJoins = sql`
  LEFT JOIN enquiries e ON e.id = m.enquiry_id
  LEFT JOIN suppliers s ON s.id = m.supplier_id
  LEFT JOIN customers c ON c.id = m.customer_id`;

/* ---------- Who is who ---------- */

/** Supplier ids by email address (main and extra addresses), lower-cased. */
async function supplierByEmail(db: Db, email: string): Promise<string | undefined> {
  const address = email.trim().toLowerCase();
  if (!address) return undefined;
  const [row] = await db.query(sql`
    SELECT id FROM suppliers
    WHERE lower(email) = ${address}
      OR ${address} = ANY (string_to_array(regexp_replace(lower(extra_emails), '\\s+', '', 'g'), ','))
    ORDER BY status = 'active' DESC, id LIMIT 1`);
  return row ? String(row.id) : (await contactByEmail(db, address, "supplier"))?.ownerId;
}

async function customerByEmail(db: Db, email: string): Promise<string | undefined> {
  const address = email.trim().toLowerCase();
  if (!address) return undefined;
  const [row] = await db.query(
    sql`SELECT id FROM customers WHERE lower(email) = ${address} ORDER BY type = 'buyer' DESC LIMIT 1`,
  );
  return row ? String(row.id) : (await contactByEmail(db, address, "customer"))?.ownerId;
}

/** Our own addresses: connected mailboxes and team members. Mail from these is outgoing. */
export async function ownAddresses(db: Db): Promise<Set<string>> {
  const rows = await db.query(sql`
    SELECT lower(email) AS email FROM mail_accounts UNION SELECT lower(email) FROM admin_users`);
  const set = new Set(rows.map((r) => str(r.email)));
  set.add("contact@exinovia.com");
  return set;
}

/* ---------- Arrival ---------- */

export interface IngestContext {
  origin: "gmail" | "upload" | "paste";
  accountId?: string;
  mailbox: string;
  externalId?: string;
  threadKey?: string;
  captureId?: string;
  actor: string;
  settings: CrmSettings;
  reader: Reader;
  own?: Set<string>;
  /** Uploaded threads: keep every message as part of the capture, never auto-link to enquiries. */
  captureOnly?: boolean;
  /** Spreadsheet rows read from a price list attachment (first sheet). */
  priceList?: EmailReading["priceList"];
}

export interface IngestResult {
  id: string;
  duplicate: boolean;
  category: EmailCategory;
  enquiryId?: string;
  supplierId?: string;
}

const referenceIn = (subject: string, body: string, scanBody: boolean) => {
  const refs = findReferences(subject);
  return refs.length ? refs : scanBody ? findReferences(body.slice(0, 4000)) : [];
};

/** Stores one email and sorts it. A message already stored (same Message-ID) is returned as is. */
export async function ingestMessage(
  db: Db,
  message: ParsedMessage,
  ctx: IngestContext,
): Promise<IngestResult> {
  const messageId = message.messageId.trim();
  if (messageId) {
    const [existing] = await db.query(
      sql`SELECT id, category, enquiry_id, supplier_id FROM emails WHERE message_id = ${messageId} LIMIT 1`,
    );
    if (existing)
      return {
        id: String(existing.id),
        duplicate: true,
        category: str(existing.category) as EmailCategory,
        enquiryId: optId(existing.enquiry_id),
        supplierId: optId(existing.supplier_id),
      };
  }
  const own = ctx.own ?? (await ownAddresses(db));
  const fromEmail = message.fromEmail.trim().toLowerCase();
  const direction: "in" | "out" = own.has(fromEmail) ? "out" : "in";
  const reading: EmailReading = {};
  let category: EmailCategory = "unsorted";
  let enquiryId: string | undefined;
  let supplierId: string | undefined;
  let customerId: string | undefined;

  const automated = direction === "in" && isAutomated(message);
  if (automated) {
    reading.automated = true;
    category = "ignored";
  } else {
    // Replies in a known thread, then a reference in the subject.
    const parent = message.inReplyTo
      ? (
          await db.query(sql`
            SELECT enquiry_id, supplier_id FROM emails
            WHERE message_id = ${message.inReplyTo.trim()} AND enquiry_id IS NOT NULL LIMIT 1`)
        )[0]
      : ctx.threadKey
        ? (
            await db.query(sql`
              SELECT enquiry_id, supplier_id FROM emails
              WHERE thread_key = ${ctx.threadKey} AND enquiry_id IS NOT NULL ORDER BY id DESC LIMIT 1`)
          )[0]
        : undefined;
    if (!ctx.captureOnly && parent?.enquiry_id) enquiryId = String(parent.enquiry_id);
    if (!ctx.captureOnly && !enquiryId && ctx.settings.linkByReference) {
      for (const reference of referenceIn(message.subject, message.text, true)) {
        const [row] = await db.query(sql`SELECT id FROM enquiries WHERE reference = ${reference}`);
        if (row) {
          enquiryId = String(row.id);
          break;
        }
      }
    }
    const counterpart = direction === "in" ? fromEmail : (message.to[0] ?? "").toLowerCase();
    supplierId =
      (parent?.supplier_id ? String(parent.supplier_id) : undefined) ??
      (await supplierByEmail(db, counterpart));
    customerId = supplierId ? undefined : await customerByEmail(db, counterpart);

    if (enquiryId) category = supplierId ? "supplier" : "enquiry";
    else if (supplierId) category = "supplier";

    if (supplierId && direction === "in" && ctx.settings.readPrices) {
      const products = enquiryId
        ? await db.query(
            sql`SELECT id, name, cas FROM enquiry_products WHERE enquiry_id = ${enquiryId} ORDER BY position`,
          )
        : [];
      reading.prices = ctx.reader.readSupplierReply(
        { subject: message.subject, text: message.text },
        products.map((p) => ({ id: String(p.id), name: str(p.name), cas: str(p.cas) })),
      );
    }

    if (!supplierId && (direction === "in" || ctx.captureOnly)) {
      const forward = findForward(message);
      const original = forward.forwarded && forward.original ? forward.original.text : message.text;
      reading.forward = forward;
      if (
        forward.forwarded &&
        forward.original?.email &&
        !own.has(forward.original.email.toLowerCase())
      )
        reading.contact = {
          name: forward.original.name,
          email: forward.original.email.toLowerCase(),
        };
      else if (direction === "in") reading.contact = { name: message.fromName, email: fromEmail };
      else {
        const theirs = splitThread(message).find(
          (part) => part.fromEmail && !own.has(part.fromEmail.toLowerCase()),
        );
        if (theirs)
          reading.contact = { name: theirs.fromName, email: theirs.fromEmail.toLowerCase() };
      }
      reading.enquiry = ctx.reader.readEnquiry({ subject: message.subject, text: original });
      reading.company = readCompany(message);
      if (!enquiryId) {
        // A new supplier or manufacturer introducing itself (or sending a price list) is sorted
        // into Potential New too, to be added to Suppliers.
        reading.senderKind = customerId
          ? "buyer"
          : readSenderKind({
              subject: message.subject,
              text: original,
              hasPriceList: Boolean(ctx.priceList?.length),
            });
        const looksLikeEnquiry =
          reading.enquiry.likelihood !== "low" || reading.enquiry.products.length > 0;
        const looksLikeSupplier = reading.senderKind !== "buyer";
        if (
          ctx.captureOnly ||
          (ctx.settings.draftEnquiries && (looksLikeEnquiry || looksLikeSupplier))
        )
          category = "potential";
        else if (customerId) category = "customer";
        if (looksLikeSupplier) reading.supplierSuggestion = true;
      }
      if (ctx.priceList?.length && ctx.settings.suggestSuppliers && category !== "enquiry") {
        reading.priceList = ctx.priceList.slice(0, 300);
        reading.supplierSuggestion = true;
      }
    }
  }

  // A conversation already marked keeps its mark; otherwise the other side's address may be.
  const party = automated
    ? undefined
    : await partyFor(db, {
        threadKey: ctx.threadKey,
        inReplyTo: message.inReplyTo.trim(),
        address: direction === "in" ? fromEmail : (message.to[0] ?? "").toLowerCase(),
      });
  if (party && reading.senderKind) {
    reading.senderKind = party;
    reading.supplierSuggestion = party !== "buyer" || undefined;
  }

  const attachments = message.attachments.map((a) => ({
    name: a.name,
    type: a.type,
    size: a.size,
  }));
  const sentAt = (
    message.date && !Number.isNaN(message.date.getTime()) ? message.date : new Date()
  ).toISOString();
  const [row] = await db.query(sql`
    INSERT INTO emails (account_id, mailbox, origin, external_id, thread_key, message_id, in_reply_to,
      direction, status, from_name, from_email, to_addrs, cc_addrs, subject, body, sent_at, attachments,
      category, enquiry_id, supplier_id, customer_id, reading, capture_id, created_by, party)
    VALUES (${ctx.accountId ?? null}, ${ctx.mailbox}, ${ctx.origin}, ${ctx.externalId ?? null},
      ${ctx.threadKey ?? messageId}, ${messageId}, ${message.inReplyTo.trim()}, ${direction},
      ${direction === "out" ? "sent" : "received"}, ${message.fromName.slice(0, 200)}, ${fromEmail},
      ${message.to.map((t) => t.toLowerCase())}::text[], ${message.cc.map((t) => t.toLowerCase())}::text[],
      ${message.subject.slice(0, 500)}, ${message.text.slice(0, 100_000)}, ${sentAt},
      ${JSON.stringify(attachments)}::jsonb, ${category}, ${enquiryId ?? null}, ${supplierId ?? null},
      ${customerId ?? null}, ${JSON.stringify(reading)}::jsonb, ${ctx.captureId ?? null}, ${ctx.actor},
      ${party ?? null})
    ON CONFLICT (account_id, external_id) DO NOTHING
    RETURNING id`);
  if (!row) {
    const [existing] = await db.query(
      sql`SELECT id, category FROM emails WHERE account_id = ${ctx.accountId ?? null} AND external_id = ${ctx.externalId ?? null}`,
    );
    return {
      id: String(existing?.id ?? ""),
      duplicate: true,
      category: str(existing?.category) as EmailCategory,
    };
  }
  const id = String(row.id);
  // The sender's formatting, shown in the email view; "" records that there is none.
  await saveEmailHtml(db, id, keepableHtml(message.html));
  if (enquiryId && !ctx.captureOnly)
    await onLinked(db, id, enquiryId, supplierId, direction, message, ctx.settings, ctx.actor);
  return { id, duplicate: false, category, enquiryId, supplierId };
}

/**
 * An email joined an enquiry: add it to the timeline, and when it is a reply, mark the supplier as
 * replied and clear that party's follow-up (if the setting is on).
 */
async function onLinked(
  db: Db,
  emailId: string,
  enquiryId: string,
  supplierId: string | undefined,
  direction: "in" | "out",
  message: Pick<ParsedMessage, "subject" | "text" | "fromName" | "fromEmail">,
  settings: CrmSettings,
  actor: string,
) {
  const queries: Query[] = [
    eventQuery(enquiryId, {
      type: "email",
      side: supplierId ? "supplier" : "buyer",
      supplierId,
      note: `${direction === "in" ? "Email from" : "Email to"} ${message.fromName || message.fromEmail}: ${message.subject}`,
      actor,
      meta: { emailId, direction, preview: message.text.replace(/\s+/g, " ").trim().slice(0, 280) },
    }),
    sql`UPDATE enquiries SET updated_at = now() WHERE id = ${enquiryId}`,
  ];
  if (direction === "in" && supplierId) {
    queries.push(sql`
      UPDATE enquiry_suppliers SET status = CASE WHEN status IN ('asked', 'no_reply') THEN 'replied' ELSE status END,
        replied_at = coalesce(replied_at, now()),
        follow_up_on = CASE WHEN ${settings.clearFollowUpOnReply} THEN NULL ELSE follow_up_on END,
        updated_at = now()
      WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId}`);
  }
  if (direction === "in" && !supplierId && settings.clearFollowUpOnReply) {
    queries.push(sql`
      UPDATE enquiries SET buyer_follow_up_on = NULL, buyer_follow_up_reason = '' WHERE id = ${enquiryId}
        AND buyer_follow_up_on IS NOT NULL`);
  }
  await db.batch(queries);
}

/* ---------- Outgoing ---------- */

export interface OutgoingEmail {
  accountId?: string;
  mailbox: string;
  threadKey?: string;
  messageId: string;
  inReplyTo?: string;
  fromName: string;
  fromEmail: string;
  to: string[];
  cc?: string[];
  subject: string;
  body: string;
  attachments?: EmailAttachmentInfo[];
  category: EmailCategory;
  enquiryId?: string;
  supplierId?: string;
  customerId?: string;
  status: "draft" | "sending";
  actor: string;
}

export async function recordOutgoing(db: Db, e: OutgoingEmail): Promise<string> {
  const [row] = await db.query(sql`
    INSERT INTO emails (account_id, mailbox, origin, thread_key, message_id, in_reply_to, direction, status,
      from_name, from_email, to_addrs, cc_addrs, subject, body, sent_at, attachments, category, enquiry_id,
      supplier_id, customer_id, created_by)
    VALUES (${e.accountId ?? null}, ${e.mailbox}, 'crm', ${e.threadKey || e.messageId}, ${e.messageId},
      ${e.inReplyTo ?? ""}, 'out', ${e.status}, ${e.fromName}, ${e.fromEmail.toLowerCase()},
      ${e.to.map((t) => t.toLowerCase())}::text[], ${(e.cc ?? []).map((t) => t.toLowerCase())}::text[],
      ${e.subject.slice(0, 500)}, ${e.body.slice(0, 100_000)}, now(), ${JSON.stringify(e.attachments ?? [])}::jsonb,
      ${e.category}, ${e.enquiryId ?? null}, ${e.supplierId ?? null}, ${e.customerId ?? null}, ${e.actor})
    RETURNING id`);
  return String(row!.id);
}

export async function markSent(
  db: Db,
  id: string,
  result: { externalId?: string; threadKey?: string; error?: string },
) {
  await db.query(sql`
    UPDATE emails SET status = ${result.error ? "failed" : "sent"}, error = ${result.error?.slice(0, 300) ?? ""},
      external_id = coalesce(${result.externalId ?? null}, external_id),
      thread_key = coalesce(${result.threadKey ?? null}, thread_key), sent_at = now()
    WHERE id = ${id}`);
}

/** Timeline entry for an email sent from the CRM. */
export async function logSent(
  db: Db,
  emailId: string,
  enquiryId: string,
  e: { supplierId?: string; to: string[]; subject: string; body: string; actor: string },
) {
  await db.query(
    eventQuery(enquiryId, {
      type: "email",
      side: e.supplierId ? "supplier" : "buyer",
      supplierId: e.supplierId,
      note: `Email to ${e.to.join(", ")}: ${e.subject}`,
      actor: e.actor,
      meta: {
        emailId,
        direction: "out",
        preview: e.body.replace(/\s+/g, " ").trim().slice(0, 280),
      },
    }),
  );
}

/* ---------- Flag and unread ---------- */

/** Records Flag or Mark unread in the CRM. Gmail is updated separately (mail-labels.ts). */
export async function setEmailState(
  db: Db,
  emailId: string,
  change: { flagged?: boolean; unread?: boolean },
) {
  const rows = await db.query(sql`
    UPDATE emails SET flagged = coalesce(${change.flagged ?? null}::boolean, flagged),
      unread = coalesce(${change.unread ?? null}::boolean, unread)
    WHERE id = ${emailId} RETURNING id`);
  return rows.length > 0;
}

export async function setSenderKind(db: Db, emailId: string, kind: SenderKind) {
  await db.query(sql`
    UPDATE emails SET reading = reading || jsonb_build_object('senderKind', ${kind}::text,
      'supplierSuggestion', ${kind !== "buyer"}::boolean)
    WHERE id = ${emailId}`);
  // Claude's reading follows the correction (a buyer keeps fresh or reference).
  await db.query(sql`
    UPDATE emails SET reading = jsonb_set(reading, '{claude,type}', to_jsonb(
      CASE WHEN ${kind}::text <> 'buyer' THEN ${kind}::text
        WHEN reading->'claude'->>'type' LIKE 'buyer%' THEN reading->'claude'->>'type'
        WHEN reading->'forward'->>'forwarded' = 'true' THEN 'buyer_reference'
        ELSE 'buyer_fresh' END))
    WHERE id = ${emailId} AND reading ? 'claude'`);
}

/* ---------- Reading the list ---------- */

export type EmailTab = "all" | "unlinked" | "customers" | "suppliers" | "potential" | "flagged";

/** Like a mailbox's folders: mail received, or mail sent. */
export type EmailBox = "inbox" | "sent" | "all";

const boxSql = (box: EmailBox | undefined): Query =>
  box === "inbox" ? sql`m.direction = 'in'` : box === "sent" ? sql`m.direction = 'out'` : sql`TRUE`;

export interface EmailFilter {
  tab?: EmailTab;
  box?: EmailBox;
  /** Potential emails from one kind of sender. */
  senderKind?: SenderKind;
  query?: string;
  limit?: number;
  offset?: number;
}

function tabSql(tab: EmailTab): Query {
  switch (tab) {
    case "unlinked":
      return sql`m.enquiry_id IS NULL AND m.supplier_id IS NULL AND m.category NOT IN ('ignored')`;
    case "customers":
      return sql`(m.party = 'buyer' OR (m.party IS NULL AND m.supplier_id IS NULL AND (m.customer_id IS NOT NULL OR m.category IN ('enquiry', 'potential', 'customer'))))`;
    case "suppliers":
      return sql`(m.party IN ('supplier', 'manufacturer') OR (m.party IS NULL AND m.supplier_id IS NOT NULL))`;
    case "potential":
      return sql`m.category = 'potential' AND m.handled_at IS NULL`;
    case "flagged":
      return sql`m.flagged AND m.category <> 'ignored'`;
    default:
      return sql`m.category <> 'ignored'`;
  }
}

export async function listEmails(
  db: Db,
  filter: EmailFilter = {},
): Promise<{ rows: CrmEmail[]; total: number }> {
  const parts: Query[] = [
    tabSql(filter.tab ?? "all"),
    boxSql(filter.box),
    sql`m.status <> 'draft'`,
  ];
  if (filter.senderKind)
    parts.push(sql`coalesce(m.reading->>'senderKind', 'buyer') = ${filter.senderKind}`);
  if (filter.query) {
    const like = `%${filter.query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    parts.push(sql`(m.subject ILIKE ${like} OR m.from_name ILIKE ${like} OR m.from_email ILIKE ${like}
      OR m.body ILIKE ${like} OR e.reference ILIKE ${like} OR s.name ILIKE ${like})`);
  }
  // Uploaded threads show once, as their newest message.
  parts.push(
    sql`(m.capture_id IS NULL OR m.id = (SELECT max(x.id) FROM emails x WHERE x.capture_id = m.capture_id))`,
  );
  const where = joinSql(parts, " AND ");
  const limit = Math.min(filter.limit ?? 50, 1000);
  const [rows, [count]] = await Promise.all([
    db.query(sql`
      SELECT ${fragment(emailColumns)} FROM emails m ${fragment(emailJoins)}
      WHERE ${fragment(where)} ORDER BY m.sent_at DESC, m.id DESC LIMIT ${limit} OFFSET ${filter.offset ?? 0}`),
    db.query(
      sql`SELECT count(*)::int AS n FROM emails m ${fragment(emailJoins)} WHERE ${fragment(where)}`,
    ),
  ]);
  return { rows: rows.map(toEmail), total: Number(count?.n ?? 0) };
}

export async function emailCounts(db: Db) {
  const [row] = await db.query(sql`
    SELECT
      count(*) FILTER (WHERE m.category <> 'ignored' AND m.status <> 'draft') AS all_count,
      count(*) FILTER (WHERE m.enquiry_id IS NULL AND m.supplier_id IS NULL AND m.category <> 'ignored' AND m.status <> 'draft') AS unlinked,
      count(*) FILTER (WHERE m.category = 'potential' AND m.handled_at IS NULL) AS potential,
      count(*) FILTER (WHERE m.category = 'potential' AND m.handled_at IS NULL
        AND coalesce(m.reading->>'senderKind', 'buyer') = 'buyer') AS potential_buyers,
      count(*) FILTER (WHERE m.category = 'potential' AND m.handled_at IS NULL
        AND m.reading->>'senderKind' = 'supplier') AS potential_suppliers,
      count(*) FILTER (WHERE m.category = 'potential' AND m.handled_at IS NULL
        AND m.reading->>'senderKind' = 'manufacturer') AS potential_manufacturers,
      count(*) FILTER (WHERE m.flagged AND m.category <> 'ignored') AS flagged,
      count(*) FILTER (WHERE m.direction = 'in' AND m.category <> 'ignored' AND m.sent_at > now() - interval '1 day') AS today
    FROM emails m
    WHERE m.capture_id IS NULL OR m.id = (SELECT max(x.id) FROM emails x WHERE x.capture_id = m.capture_id)`);
  return {
    all: Number(row?.all_count ?? 0),
    unlinked: Number(row?.unlinked ?? 0),
    potential: Number(row?.potential ?? 0),
    potentialBuyers: Number(row?.potential_buyers ?? 0),
    potentialSuppliers: Number(row?.potential_suppliers ?? 0),
    potentialManufacturers: Number(row?.potential_manufacturers ?? 0),
    flagged: Number(row?.flagged ?? 0),
    today: Number(row?.today ?? 0),
  };
}

export async function getEmail(db: Db, id: string): Promise<CrmEmail | undefined> {
  if (!validId(id)) return undefined;
  const [row] = await db.query(sql`
    SELECT ${fragment(emailColumns)} FROM emails m ${fragment(emailJoins)} WHERE m.id = ${id}`);
  return row ? toEmail(row) : undefined;
}

/** The other messages of the same thread or uploaded file, oldest first. */
export async function threadOf(db: Db, email: CrmEmail): Promise<CrmEmail[]> {
  const rows = email.captureId
    ? await db.query(sql`
        SELECT ${fragment(emailColumns)} FROM emails m ${fragment(emailJoins)}
        WHERE m.capture_id = ${email.captureId} ORDER BY m.sent_at, m.id`)
    : email.threadKey
      ? await db.query(sql`
          SELECT ${fragment(emailColumns)} FROM emails m ${fragment(emailJoins)}
          WHERE m.thread_key = ${email.threadKey} AND m.status <> 'draft' ORDER BY m.sent_at, m.id LIMIT 50`)
      : [];
  return rows.length ? rows.map(toEmail) : [email];
}

export async function emailsForEnquiry(db: Db, enquiryId: string): Promise<CrmEmail[]> {
  const rows = await db.query(sql`
    SELECT ${fragment(emailColumns)} FROM emails m ${fragment(emailJoins)}
    WHERE m.enquiry_id = ${enquiryId} ORDER BY m.sent_at DESC, m.id DESC LIMIT 200`);
  return rows.map(toEmail);
}

export async function emailsForCustomer(db: Db, customerId: string): Promise<CrmEmail[]> {
  const rows = await db.query(sql`
    SELECT ${fragment(emailColumns)} FROM emails m ${fragment(emailJoins)}
    WHERE m.customer_id = ${customerId}
       OR m.enquiry_id IN (SELECT id FROM enquiries WHERE customer_id = ${customerId})
         AND m.supplier_id IS NULL
    ORDER BY m.sent_at DESC, m.id DESC LIMIT 100`);
  return rows.map(toEmail);
}

export async function emailsForSupplier(db: Db, supplierId: string): Promise<CrmEmail[]> {
  const rows = await db.query(sql`
    SELECT ${fragment(emailColumns)} FROM emails m ${fragment(emailJoins)}
    WHERE m.supplier_id = ${supplierId} ORDER BY m.sent_at DESC, m.id DESC LIMIT 100`);
  return rows.map(toEmail);
}

/* ---------- Team actions ---------- */

/** Links an email (and the rest of its uploaded thread) to an enquiry, on the buyer or a supplier side. */
export async function linkEmail(
  db: Db,
  emailId: string,
  enquiryId: string,
  supplierId: string | undefined,
  settings: CrmSettings,
  actor: string,
) {
  const email = await getEmail(db, emailId);
  if (!email) return false;
  const ids = email.captureId
    ? (await db.query(sql`SELECT id FROM emails WHERE capture_id = ${email.captureId}`)).map((r) =>
        String(r.id),
      )
    : [emailId];
  await db.query(sql`
    UPDATE emails SET enquiry_id = ${enquiryId}, supplier_id = coalesce(${supplierId ?? null}, supplier_id),
      category = ${supplierId ? "supplier" : "enquiry"}, handled_by = ${actor}, handled_at = now()
    WHERE id = ANY (${ids}::bigint[])`);
  await onLinked(
    db,
    emailId,
    enquiryId,
    supplierId,
    email.direction,
    { ...email, text: email.body },
    settings,
    actor,
  );
  return true;
}

/** "Not an enquiry": the email leaves the potential list (it stays in the mailbox view). */
export async function dismissEmail(db: Db, emailId: string, actor: string) {
  const email = await getEmail(db, emailId);
  if (!email) return false;
  await db.query(sql`
    UPDATE emails SET category = CASE WHEN category = 'potential' THEN 'unsorted' ELSE category END,
      handled_by = ${actor}, handled_at = now()
    WHERE id = ${emailId} OR (capture_id IS NOT NULL AND capture_id = ${email.captureId ?? null})`);
  return true;
}

/** Back to the potential list (undo "Not an enquiry"). */
export async function markPotential(db: Db, emailId: string) {
  await db.query(sql`
    UPDATE emails SET category = 'potential', handled_by = '', handled_at = NULL
    WHERE id = ${emailId} AND enquiry_id IS NULL AND supplier_id IS NULL`);
}

/** The email was registered as an enquiry: it and its thread now belong to that enquiry. */
export async function markRegistered(
  db: Db,
  emailId: string,
  enquiryId: string,
  customerId: string | undefined,
  actor: string,
) {
  const email = await getEmail(db, emailId);
  if (!email) return;
  await db.query(sql`
    UPDATE emails SET enquiry_id = ${enquiryId}, customer_id = coalesce(${customerId ?? null}, customer_id),
      category = 'enquiry', handled_by = ${actor}, handled_at = now()
    WHERE id = ${emailId}
      OR (capture_id IS NOT NULL AND capture_id = ${email.captureId ?? null})
      OR (thread_key <> '' AND thread_key = ${email.threadKey} AND supplier_id IS NULL)`);
  await db.query(
    eventQuery(enquiryId, {
      type: "email",
      side: "buyer",
      note: `Registered from the email “${email.subject || "(no subject)"}” from ${email.fromName || email.fromEmail}`,
      actor,
      meta: {
        emailId,
        direction: email.direction,
        preview: email.body.replace(/\s+/g, " ").trim().slice(0, 280),
      },
    }),
  );
}

export async function linkEmailToSupplier(
  db: Db,
  emailId: string,
  supplierId: string,
  actor: string,
) {
  await db.query(sql`
    UPDATE emails SET supplier_id = ${supplierId}, category = CASE WHEN enquiry_id IS NULL THEN 'supplier' ELSE category END,
      handled_by = ${actor}, handled_at = now()
    WHERE id = ${emailId}`);
}

export async function deleteCapture(db: Db, captureId: string) {
  await db.query(sql`DELETE FROM emails WHERE capture_id = ${captureId} AND enquiry_id IS NULL`);
}

/* ---------- Buyer, supplier or manufacturer ---------- */

/** The mark a new email takes: its conversation's, or the one remembered for the other side. */
async function partyFor(
  db: Db,
  where: { threadKey?: string; inReplyTo: string; address: string },
): Promise<MailParty | undefined> {
  const [row] = await db.query(sql`
    SELECT party FROM (
      SELECT party, 1 AS rank FROM emails
        WHERE party IS NOT NULL AND (
          (${where.threadKey ?? ""} <> '' AND thread_key = ${where.threadKey ?? ""})
          OR (${where.inReplyTo} <> '' AND message_id = ${where.inReplyTo}))
      UNION ALL
      SELECT party, 2 FROM mail_parties WHERE ${where.address} <> '' AND address = ${where.address}
    ) p ORDER BY rank LIMIT 1`);
  const party = row?.party as MailParty | undefined;
  return party && mailParties.includes(party) ? party : undefined;
}

/** The other side of an email: who sent it, or for mail sent, who it went to. */
export function otherSide(email: CrmEmail, own: Set<string>): string | undefined {
  const address = (email.direction === "in" ? email.fromEmail : email.to[0])?.trim().toLowerCase();
  return address && !own.has(address) ? address : undefined;
}

/**
 * Marks a conversation as with a buyer, supplier or manufacturer (or clears the mark): every
 * email of the conversation, and, with `future`, the other side's address, so its earlier unmarked
 * emails and every later one are marked too. Potential emails are sorted the same way.
 */
export async function markParty(
  db: Db,
  email: CrmEmail,
  party: MailParty | undefined,
  options: { future: boolean; own: Set<string>; actor: string },
): Promise<{ emails: number; address?: string }> {
  const thread = email.captureId
    ? sql`capture_id = ${email.captureId}`
    : email.threadKey
      ? sql`thread_key = ${email.threadKey}`
      : sql`id = ${email.id}`;
  const address = otherSide(email, options.own);
  const changed = await db.query(sql`
    UPDATE emails SET party = ${party ?? null} WHERE id = ${email.id} OR ${fragment(thread)}
    RETURNING id`);
  let count = changed.length;
  if (address) {
    if (party && options.future) {
      await db.query(sql`
        INSERT INTO mail_parties (address, party, set_by) VALUES (${address}, ${party}, ${options.actor})
        ON CONFLICT (address) DO UPDATE SET party = excluded.party, set_by = excluded.set_by, set_at = now()`);
      const more = await db.query(sql`
        UPDATE emails SET party = ${party}
        WHERE party IS NULL AND (lower(from_email) = ${address} OR ${address} = ANY (to_addrs))
        RETURNING id`);
      count += more.length;
    } else if (!party) {
      await db.query(sql`DELETE FROM mail_parties WHERE address = ${address}`);
    }
  }
  if (party) {
    const potential = await db.query(sql`
      SELECT id FROM emails
      WHERE party = ${party} AND category = 'potential' AND handled_at IS NULL
        AND coalesce(reading->>'senderKind', 'buyer') <> ${party}
      LIMIT 200`);
    for (const row of potential) await setSenderKind(db, String(row.id), party);
  }
  return { emails: count, address: party && options.future ? address : undefined };
}

/** Counts for the Email page's folders and filters, within one folder. */
export async function mailboxCounts(db: Db, box: EmailBox) {
  const [row] = await db.query(sql`
    SELECT
      count(*) FILTER (WHERE m.direction = 'in' AND m.category <> 'ignored') AS inbox,
      count(*) FILTER (WHERE m.direction = 'out' AND m.category <> 'ignored') AS sent,
      count(*) FILTER (WHERE ${fragment(boxSql(box))} AND ${fragment(tabSql("all"))}) AS all_count,
      count(*) FILTER (WHERE ${fragment(boxSql(box))} AND ${fragment(tabSql("unlinked"))}) AS unlinked,
      count(*) FILTER (WHERE ${fragment(boxSql(box))} AND ${fragment(tabSql("customers"))}) AS customers,
      count(*) FILTER (WHERE ${fragment(boxSql(box))} AND ${fragment(tabSql("suppliers"))}) AS suppliers,
      count(*) FILTER (WHERE ${fragment(boxSql(box))} AND ${fragment(tabSql("flagged"))}) AS flagged
    FROM emails m
    WHERE m.status <> 'draft'
      AND (m.capture_id IS NULL OR m.id = (SELECT max(x.id) FROM emails x WHERE x.capture_id = m.capture_id))`);
  const n = (key: string) => Number(row?.[key] ?? 0);
  return {
    inbox: n("inbox"),
    sent: n("sent"),
    all: n("all_count"),
    unlinked: n("unlinked"),
    customers: n("customers"),
    suppliers: n("suppliers"),
    flagged: n("flagged"),
  };
}
