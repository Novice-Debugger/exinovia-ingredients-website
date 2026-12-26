import { sql, type Db, type Query, type Row } from "@/lib/admin/db";
import { normaliseName } from "@/lib/admin/ingredient-match";
import type { RfqCompany, Sender } from "@/lib/admin/rfq-email";
import { splitEmails } from "@/lib/admin/supplier-values";
import type { Mailer } from "@/lib/mail/types";
import { addDays, todayIso } from "./dates";
import { eventQuery, setStage, validId, type CatalogLookup, type CrmProduct } from "./enquiries";
import { renderEnquiryRfq } from "./rfq-email";
import { getSettings } from "./settings";
import type { EnquirySupplierStatus, MatchType, QuoteStatus } from "./values";

/**
 * The suppliers side of an enquiry: which suppliers list each product, the requests for quotation
 * sent to them (one email per supplier, asking only for the products it lists), their prices, the
 * price chosen per product, and supplier follow-ups. No Next.js imports, so it is tested against
 * PGlite with a fake mailer.
 */

export interface SourcingSupplier {
  rowId: string;
  supplierId: string;
  name: string;
  type: string;
  city: string;
  state: string;
  contactName: string;
  emails: string[];
  /** The supplier's contact chosen for this enquiry; unset means the main contact. */
  contactId?: string;
  status: EnquirySupplierStatus;
  shortlisted: boolean;
  error: string;
  rfqSentAt?: Date;
  repliedAt?: Date;
  followUpOn?: string;
  followUpReason: string;
  followUps: number;
  /** Median hours this supplier took to reply on earlier enquiries. */
  typicalReplyHours?: number;
}

export interface SourcingQuote {
  id: string;
  supplierId: string;
  productId: string;
  status: QuoteStatus;
  match: MatchType;
  price?: number;
  currency: string;
  priceUnit: string;
  moqKg?: number;
  leadDays?: number;
  notes: string;
  selected: boolean;
  quotedAt?: Date;
  /** The supplier's listed terms for this ingredient, from their product list. */
  listed?: { price?: number; currency: string; priceUnit: string; moqKg?: number; updatedAt: Date };
}

export interface RecentPrice {
  productId: string;
  supplierId: string;
  supplierName: string;
  price: number;
  currency: string;
  priceUnit: string;
  date: Date;
}

export interface Sourcing {
  suppliers: SourcingSupplier[];
  quotes: SourcingQuote[];
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const num = (v: unknown) => (v === null || v === undefined || v === "" ? undefined : Number(v));
const date = (v: unknown) => (v ? new Date(v as string) : undefined);

/* ---------- Matching ---------- */

interface Candidate {
  supplierId: string;
  key: string;
  slug?: string;
  name: string;
}

/**
 * How a supplier's listed ingredient relates to an enquiry product: the same catalogue ingredient
 * (by CAS when the catalogue has one), a similar name, or another ingredient in the same category.
 */
export function matchType(
  product: Pick<CrmProduct, "ingredientKey" | "productSlug" | "name" | "cas">,
  candidate: Candidate,
  catalog: CatalogLookup,
): MatchType | undefined {
  if (candidate.key === product.ingredientKey) return product.cas ? "cas" : "exact";
  const a = normaliseName(product.name);
  const b = normaliseName(candidate.name);
  if (a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a))) return "name";
  if (product.productSlug && candidate.slug) {
    const mine = catalog.product(product.productSlug)?.category;
    if (mine && catalog.product(candidate.slug)?.category === mine) return "category";
  }
  return undefined;
}

const matchRank: Record<MatchType, number> = { cas: 0, exact: 0, name: 1, manual: 1, category: 2 };
/** Most suppliers suggested per product from the same category alone. */
const CATEGORY_LIMIT = 5;

/**
 * Adds every active supplier that lists one of the enquiry's products (best match per supplier and
 * product). Suppliers the team removed stay removed; existing rows are left as they are.
 */
export async function refreshMatches(db: Db, enquiryId: string, catalog: CatalogLookup) {
  const products = await db.query(
    sql`SELECT id, ingredient_key, product_slug, name, cas FROM enquiry_products WHERE enquiry_id = ${enquiryId}`,
  );
  if (products.length === 0) return 0;
  const keys = products.map((p) => str(p.ingredient_key));
  const candidates = (
    await db.query(sql`
      SELECT i.supplier_id, i.ingredient_key, i.product_slug, i.ingredient_name
      FROM supplier_ingredients i JOIN suppliers s ON s.id = i.supplier_id
      WHERE s.status = 'active'
        AND (i.ingredient_key = ANY (${keys}::text[]) OR i.product_slug IS NOT NULL OR i.ingredient_key LIKE 'x:%')`)
  ).map((r): Candidate => ({
    supplierId: String(r.supplier_id),
    key: str(r.ingredient_key),
    slug: (r.product_slug as string | null) ?? undefined,
    name: str(r.ingredient_name),
  }));

  const best = new Map<string, { supplierId: string; productId: string; match: MatchType }>();
  for (const p of products) {
    const product = {
      ingredientKey: str(p.ingredient_key),
      productSlug: (p.product_slug as string | null) ?? undefined,
      name: str(p.name),
      cas: str(p.cas),
    };
    const perSupplier = new Map<string, { match: MatchType; count: number }>();
    for (const c of candidates) {
      const match = matchType(product, c, catalog);
      if (!match) continue;
      const seen = perSupplier.get(c.supplierId);
      if (!seen || matchRank[match] < matchRank[seen.match])
        perSupplier.set(c.supplierId, { match, count: (seen?.count ?? 0) + 1 });
      else seen.count++;
    }
    const strong = [...perSupplier].filter(([, v]) => v.match !== "category");
    const category = [...perSupplier]
      .filter(([, v]) => v.match === "category")
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, CATEGORY_LIMIT);
    for (const [supplierId, v] of [...strong, ...category])
      best.set(`${supplierId}:${String(p.id)}`, {
        supplierId,
        productId: String(p.id),
        match: v.match,
      });
  }
  if (best.size === 0) return 0;
  const rows = JSON.stringify(
    [...best.values()].map((b) => ({
      supplier_id: Number(b.supplierId),
      product_id: Number(b.productId),
      match: b.match,
    })),
  );
  const supplierIds = [...new Set([...best.values()].map((b) => b.supplierId))];
  const contacts = await db.query(
    sql`SELECT id, email, extra_emails FROM suppliers WHERE id = ANY (${supplierIds}::bigint[])`,
  );
  const supplierRows = JSON.stringify(
    contacts.map((c) => ({
      supplier_id: Number(c.id),
      emails: [...new Set([str(c.email), ...splitEmails(str(c.extra_emails))].filter(Boolean))],
    })),
  );
  await db.batch([
    sql`
      INSERT INTO enquiry_suppliers (enquiry_id, supplier_id, emails, added_by)
      SELECT ${enquiryId}, x.supplier_id, x.emails, 'matching'
      FROM jsonb_to_recordset(${supplierRows}::jsonb) AS x(supplier_id BIGINT, emails TEXT[])
      ON CONFLICT (enquiry_id, supplier_id) DO NOTHING`,
    sql`
      INSERT INTO enquiry_quotes (enquiry_id, supplier_id, product_id, match)
      SELECT ${enquiryId}, x.supplier_id, x.product_id, x.match
      FROM jsonb_to_recordset(${rows}::jsonb) AS x(supplier_id BIGINT, product_id BIGINT, match TEXT)
      JOIN enquiry_suppliers es ON es.enquiry_id = ${enquiryId} AND es.supplier_id = x.supplier_id
        AND es.status <> 'removed'
      ON CONFLICT (supplier_id, product_id) DO NOTHING`,
  ]);
  return best.size;
}

/**
 * Who at the supplier gets this enquiry's price request: the chosen contact plus the contacts
 * copied on every request. No contact chosen means the main contact, as before.
 */
export async function setEnquirySupplierContact(
  db: Db,
  enquiryId: string,
  supplierId: string,
  contactId: string | undefined,
) {
  if (!validId(supplierId)) return false;
  const [supplier] = await db.query(
    sql`SELECT email, extra_emails FROM suppliers WHERE id = ${supplierId}`,
  );
  if (!supplier) return false;
  let emails: string[];
  if (contactId) {
    const contacts = await db.query(sql`
      SELECT id, email, copy_on_rfq FROM contacts WHERE supplier_id = ${supplierId} AND email <> ''`);
    const chosen = contacts.find((c) => String(c.id) === contactId);
    if (!chosen) return false;
    emails = [
      ...new Set([
        str(chosen.email),
        ...contacts.filter((c) => c.copy_on_rfq === true).map((c) => str(c.email)),
      ]),
    ];
  } else
    emails = [
      ...new Set([str(supplier.email), ...splitEmails(str(supplier.extra_emails))].filter(Boolean)),
    ];
  const rows = await db.query(sql`
    UPDATE enquiry_suppliers SET contact_id = ${contactId ?? null}, emails = ${emails}::text[], updated_at = now()
    WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId} RETURNING id`);
  return rows.length > 0;
}

/** Adds a supplier by hand, for the products given (or every product). */
export async function addSupplier(
  db: Db,
  enquiryId: string,
  supplierId: string,
  productIds: string[] | undefined,
  actor: string,
) {
  if (!validId(supplierId)) return false;
  const [supplier] = await db.query(
    sql`SELECT id, name, email, extra_emails FROM suppliers WHERE id = ${supplierId}`,
  );
  if (!supplier) return false;
  const emails = [
    ...new Set([str(supplier.email), ...splitEmails(str(supplier.extra_emails))].filter(Boolean)),
  ];
  const products = await db.query(
    sql`SELECT id FROM enquiry_products WHERE enquiry_id = ${enquiryId}`,
  );
  const wanted = products
    .map((p) => String(p.id))
    .filter((id) => !productIds || productIds.length === 0 || productIds.includes(id));
  await db.batch([
    sql`
      INSERT INTO enquiry_suppliers (enquiry_id, supplier_id, emails, added_by)
      VALUES (${enquiryId}, ${supplierId}, ${emails}::text[], ${actor})
      ON CONFLICT (enquiry_id, supplier_id) DO UPDATE SET
        status = CASE WHEN enquiry_suppliers.status = 'removed' THEN 'matched' ELSE enquiry_suppliers.status END,
        updated_at = now()`,
    ...wanted.map(
      (productId) => sql`
        INSERT INTO enquiry_quotes (enquiry_id, supplier_id, product_id, match)
        VALUES (${enquiryId}, ${supplierId}, ${productId}, 'manual')
        ON CONFLICT (supplier_id, product_id) DO UPDATE SET match = 'manual'
        WHERE enquiry_quotes.match = 'category'`,
    ),
    eventQuery(enquiryId, {
      type: "supplier_added",
      side: "supplier",
      supplierId,
      note: `${str(supplier.name)} added`,
      actor,
    }),
  ]);
  return true;
}

/** Takes a supplier off this enquiry (only before it has been asked). */
export async function removeSupplier(db: Db, enquiryId: string, supplierId: string, actor: string) {
  const rows = await db.query(sql`
    UPDATE enquiry_suppliers SET status = 'removed', follow_up_on = NULL, updated_at = now()
    WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId} AND status IN ('matched', 'failed')
    RETURNING id`);
  if (rows.length === 0) return false;
  await db.batch([
    sql`DELETE FROM enquiry_quotes WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId} AND status = 'matched'`,
    eventQuery(enquiryId, {
      type: "supplier_removed",
      side: "supplier",
      supplierId,
      note: "Removed from this enquiry",
      actor,
    }),
  ]);
  return true;
}

/* ---------- Reading ---------- */

export async function getSourcing(db: Db, enquiryId: string): Promise<Sourcing> {
  const [suppliers, quotes] = await Promise.all([
    db.query(sql`
      SELECT es.*, es.follow_up_on::text AS follow_up_text, s.name, s.type, s.city, s.state, s.contact_name,
        (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM (o.replied_at - o.rfq_sent_at)) / 3600)
          FROM enquiry_suppliers o WHERE o.supplier_id = es.supplier_id
            AND o.replied_at IS NOT NULL AND o.rfq_sent_at IS NOT NULL) AS reply_hours
      FROM enquiry_suppliers es JOIN suppliers s ON s.id = es.supplier_id
      WHERE es.enquiry_id = ${enquiryId} AND es.status <> 'removed'
      ORDER BY CASE es.status WHEN 'replied' THEN 0 WHEN 'asked' THEN 1 WHEN 'no_reply' THEN 2 ELSE 3 END,
        lower(s.name)`),
    db.query(sql`
      SELECT q.*, si.price AS listed_price, si.currency AS listed_currency, si.price_unit AS listed_unit,
        si.moq_kg AS listed_moq, si.updated_at AS listed_at
      FROM enquiry_quotes q
      JOIN enquiry_products p ON p.id = q.product_id
      JOIN enquiry_suppliers es ON es.enquiry_id = q.enquiry_id AND es.supplier_id = q.supplier_id
      LEFT JOIN LATERAL (
        SELECT * FROM supplier_ingredients i
        WHERE i.supplier_id = q.supplier_id AND i.ingredient_key = p.ingredient_key
        ORDER BY i.updated_at DESC LIMIT 1
      ) si ON TRUE
      WHERE q.enquiry_id = ${enquiryId} AND es.status <> 'removed'`),
  ]);
  return {
    suppliers: suppliers.map(toSupplier),
    quotes: quotes.map(toQuote),
  };
}

const toSupplier = (row: Row): SourcingSupplier => ({
  rowId: String(row.id),
  supplierId: String(row.supplier_id),
  name: str(row.name),
  type: str(row.type),
  city: str(row.city),
  state: str(row.state),
  contactName: str(row.contact_name),
  emails: (row.emails as string[] | null) ?? [],
  contactId: row.contact_id ? String(row.contact_id) : undefined,
  status: str(row.status) as EnquirySupplierStatus,
  shortlisted: row.shortlisted === true,
  error: str(row.error),
  rfqSentAt: date(row.rfq_sent_at),
  repliedAt: date(row.replied_at),
  followUpOn: (row.follow_up_text as string | null) ?? undefined,
  followUpReason: str(row.follow_up_reason),
  followUps: Number(row.follow_ups ?? 0),
  typicalReplyHours: num(row.reply_hours),
});

const toQuote = (row: Row): SourcingQuote => ({
  id: String(row.id),
  supplierId: String(row.supplier_id),
  productId: String(row.product_id),
  status: str(row.status) as QuoteStatus,
  match: (str(row.match) || "manual") as MatchType,
  price: num(row.price),
  currency: str(row.currency) || "INR",
  priceUnit: str(row.price_unit) || "kg",
  moqKg: num(row.moq_kg),
  leadDays: num(row.lead_days),
  notes: str(row.notes),
  selected: row.selected === true,
  quotedAt: date(row.quoted_at),
  listed: row.listed_at
    ? {
        price: num(row.listed_price),
        currency: str(row.listed_currency) || "INR",
        priceUnit: str(row.listed_unit) || "kg",
        moqKg: num(row.listed_moq),
        updatedAt: new Date(row.listed_at as string),
      }
    : undefined,
});

/** The lowest quoted price per product (same currency and unit only); ties go to the shorter lead time. */
export function bestQuotes(quotes: SourcingQuote[]): Map<string, string> {
  const best = new Map<string, SourcingQuote>();
  for (const q of quotes) {
    if (q.status !== "quoted" || q.price === undefined) continue;
    const current = best.get(q.productId);
    if (
      !current ||
      (q.currency === current.currency &&
        q.priceUnit === current.priceUnit &&
        (q.price < current.price! ||
          (q.price === current.price && (q.leadDays ?? 999) < (current.leadDays ?? 999))))
    )
      best.set(q.productId, q);
  }
  return new Map([...best].map(([productId, q]) => [productId, q.id]));
}

/**
 * The fewest suppliers that together price every product that has a price: repeatedly takes the
 * supplier covering most of the remaining products (cheaper total first on a tie).
 */
export function fewestSuppliers(
  quotes: SourcingQuote[],
): { supplierId: string; productIds: string[] }[] {
  const priced = quotes.filter((q) => q.status === "quoted" && q.price !== undefined);
  const remaining = new Set(priced.map((q) => q.productId));
  const plan: { supplierId: string; productIds: string[] }[] = [];
  while (remaining.size > 0) {
    const bySupplier = new Map<string, SourcingQuote[]>();
    for (const q of priced)
      if (remaining.has(q.productId))
        bySupplier.set(q.supplierId, [...(bySupplier.get(q.supplierId) ?? []), q]);
    const [supplierId, covered] = [...bySupplier].sort(
      (a, b) =>
        b[1].length - a[1].length ||
        a[1].reduce((t, q) => t + q.price!, 0) - b[1].reduce((t, q) => t + q.price!, 0),
    )[0]!;
    // A supplier with two prices for one product counts it once, at its lower price.
    const productIds = [...new Set(covered.map((q) => q.productId))];
    plan.push({ supplierId, productIds });
    productIds.forEach((id) => remaining.delete(id));
  }
  return plan;
}

/** Prices for the enquiry's ingredients from the last `days` days: supplier lists and earlier quotes. */
export async function recentPrices(
  db: Db,
  enquiryId: string,
  days: number,
): Promise<RecentPrice[]> {
  const rows = await db.query(sql`
    WITH mine AS (SELECT id, ingredient_key FROM enquiry_products WHERE enquiry_id = ${enquiryId}),
    found AS (
      SELECT m.id AS product_id, i.supplier_id, i.price, i.currency, i.price_unit, i.updated_at AS at
      FROM mine m JOIN supplier_ingredients i ON i.ingredient_key = m.ingredient_key
      WHERE i.price IS NOT NULL AND i.updated_at >= now() - make_interval(days => ${days})
      UNION ALL
      SELECT m.id, q.supplier_id, q.price, q.currency, q.price_unit, q.quoted_at
      FROM mine m JOIN enquiry_products p ON p.ingredient_key = m.ingredient_key AND p.enquiry_id <> ${enquiryId}
      JOIN enquiry_quotes q ON q.product_id = p.id
      WHERE q.status = 'quoted' AND q.price IS NOT NULL AND q.quoted_at >= now() - make_interval(days => ${days})
    )
    SELECT DISTINCT ON (f.product_id) f.*, s.name AS supplier_name
    FROM found f JOIN suppliers s ON s.id = f.supplier_id AND s.status = 'active'
    ORDER BY f.product_id, f.at DESC`);
  return rows.map((r) => ({
    productId: String(r.product_id),
    supplierId: String(r.supplier_id),
    supplierName: str(r.supplier_name),
    price: Number(r.price),
    currency: str(r.currency) || "INR",
    priceUnit: str(r.price_unit) || "kg",
    date: new Date(r.at as string),
  }));
}

/* ---------- Requests for quotation ---------- */

export interface RfqSendOptions {
  mailer: Mailer;
  from: string;
  replyTo: string;
  sender: Sender;
  company: RfqCompany;
  concurrency?: number;
  /** The connected mailbox sending (Gmail), and the address shown as the sender. */
  accountId?: string;
  fromEmail?: string;
}

/** What one supplier's RFQ email will contain: the enquiry's code and only the products it lists. */
export async function rfqContent(db: Db, enquiryId: string, supplierId: string) {
  const [enquiry] = await db.query(
    sql`SELECT reference, deliver_to, needed_by FROM enquiries WHERE id = ${enquiryId}`,
  );
  const [supplier] = await db.query(
    sql`SELECT s.name, s.contact_name FROM suppliers s WHERE s.id = ${supplierId}`,
  );
  if (!enquiry || !supplier) return undefined;
  const products = await db.query(sql`
    SELECT p.* FROM enquiry_products p JOIN enquiry_quotes q ON q.product_id = p.id
    WHERE p.enquiry_id = ${enquiryId} AND q.supplier_id = ${supplierId} AND p.outcome = 'open'
      AND q.match <> 'category'
    ORDER BY p.position, p.id`);
  return {
    reference: str(enquiry.reference),
    deliverTo: str(enquiry.deliver_to),
    neededBy: str(enquiry.needed_by),
    supplierName: str(supplier.name),
    contactName: str(supplier.contact_name),
    products: products.map((p) => ({
      name: str(p.name),
      cas: str(p.cas),
      grade: str(p.grade),
      quantity: num(p.quantity),
      unit: str(p.unit) || "kg",
      packing: str(p.packing),
    })),
  };
}

/**
 * Sends one email per chosen supplier that has not been asked yet (or failed before). Each result
 * is saved as soon as it is known. The first request moves the enquiry to Sourcing; each one sets
 * that supplier's follow-up.
 */
export async function sendRfqs(
  db: Db,
  enquiryId: string,
  supplierIds: string[],
  options: RfqSendOptions,
  actor: string,
  now = new Date(),
): Promise<{ sent: number; failed: number; skipped: number }> {
  const ids = [...new Set(supplierIds.filter(validId))];
  if (ids.length === 0) return { sent: 0, failed: 0, skipped: 0 };
  const settings = await getSettings(db);
  const followUpOn = addDays(todayIso(now), settings.supplierFollowUpDays);
  // Claim the rows so a second click cannot send twice.
  const claimed = await db.query(sql`
    UPDATE enquiry_suppliers SET status = 'sending', updated_at = now()
    WHERE enquiry_id = ${enquiryId} AND supplier_id = ANY (${ids}::bigint[]) AND status IN ('matched', 'failed')
    RETURNING supplier_id, emails`);
  let sent = 0;
  let failed = 0;
  const queue = [...claimed];
  const worker = async () => {
    for (let row = queue.shift(); row; row = queue.shift()) {
      const supplierId = String(row.supplier_id);
      const emails = (row.emails as string[] | null) ?? [];
      try {
        if (emails.length === 0) throw new Error("This supplier has no email address.");
        const content = await rfqContent(db, enquiryId, supplierId);
        if (!content || content.products.length === 0)
          throw new Error("There are no open products to ask this supplier about.");
        const email = renderEnquiryRfq(content, options.sender, options.company);
        const messageId = `<crm-${crypto.randomUUID()}@exinovia.com>`;
        const sentMail = await options.mailer.send({
          to: emails,
          from: options.from,
          replyTo: options.replyTo,
          messageId,
          ...email,
        });
        // Stored so the supplier's reply in this thread is linked back to them.
        const [stored] = await db.query(sql`
          INSERT INTO emails (account_id, mailbox, origin, external_id, thread_key, message_id, direction, status,
            from_name, from_email, to_addrs, subject, body, sent_at, category, enquiry_id, supplier_id, created_by)
          VALUES (${options.accountId ?? null}, ${options.fromEmail ?? ""}, 'crm', ${sentMail?.id ?? null},
            ${sentMail?.threadId ?? messageId}, ${messageId}, 'out', 'sent', ${options.company.name},
            ${(options.fromEmail ?? "").toLowerCase()}, ${emails}::text[], ${email.subject}, ${email.text},
            now(), 'supplier', ${enquiryId}, ${supplierId}, ${actor})
          RETURNING id`);
        await db.batch([
          sql`
            UPDATE enquiry_suppliers SET status = 'asked', error = '', rfq_sent_at = now(), email_id = ${stored?.id ?? null},
              follow_up_on = ${followUpOn}, follow_up_reason = 'No reply to the RFQ', updated_at = now()
            WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId}`,
          sql`UPDATE enquiry_quotes SET status = 'asked', updated_at = now()
            WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId} AND status = 'matched'
              AND match <> 'category'`,
          eventQuery(enquiryId, {
            type: "rfq_sent",
            side: "supplier",
            supplierId,
            note: email.subject,
            actor,
            meta: { to: emails, products: content.products.map((p) => p.name), followUpOn },
          }),
        ]);
        sent++;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await db.query(sql`
          UPDATE enquiry_suppliers SET status = 'failed', error = ${message.slice(0, 300)}, updated_at = now()
          WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId}`);
        failed++;
      }
    }
  };
  await Promise.all(Array.from({ length: options.concurrency ?? 3 }, worker));
  if (sent > 0) {
    const [row] = await db.query(sql`SELECT status FROM enquiries WHERE id = ${enquiryId}`);
    if (row?.status === "registered")
      await setStage(db, enquiryId, "sourcing", actor, {
        automatic: true,
        note: "First request for quotation sent",
      });
  }
  return { sent, failed, skipped: ids.length - claimed.length };
}

/** Rows left "sending" by a send that was cut off can be sent again. */
export async function releaseStuckSends(db: Db, enquiryId: string, olderThanMinutes = 5) {
  await db.query(sql`
    UPDATE enquiry_suppliers SET status = 'matched', updated_at = now()
    WHERE enquiry_id = ${enquiryId} AND status = 'sending'
      AND updated_at < now() - make_interval(mins => ${olderThanMinutes})`);
}

/* ---------- Quotes ---------- */

export interface QuoteInput {
  status: "quoted" | "not_available" | "asked";
  price?: number;
  currency: string;
  priceUnit: string;
  moqKg?: number;
  leadDays?: number;
  notes: string;
}

/**
 * Records a supplier's answer for one product. Any answer counts as a reply: the supplier's
 * follow-up is cleared once no product is still waiting on it.
 */
export async function recordQuote(
  db: Db,
  enquiryId: string,
  quoteId: string,
  input: QuoteInput,
  actor: string,
) {
  const [quote] = await db.query(sql`
    SELECT q.supplier_id, p.name AS product_name, s.name AS supplier_name FROM enquiry_quotes q
    JOIN enquiry_products p ON p.id = q.product_id JOIN suppliers s ON s.id = q.supplier_id
    WHERE q.id = ${quoteId} AND q.enquiry_id = ${enquiryId}`);
  if (!quote) return false;
  const supplierId = String(quote.supplier_id);
  const priced = input.status === "quoted";
  await db.batch([
    sql`
      UPDATE enquiry_quotes SET status = ${input.status},
        price = ${priced ? (input.price ?? null) : null}, currency = ${input.currency},
        price_unit = ${input.priceUnit}, moq_kg = ${priced ? (input.moqKg ?? null) : null},
        lead_days = ${priced ? (input.leadDays ?? null) : null}, notes = ${input.notes},
        selected = CASE WHEN ${priced} THEN selected ELSE FALSE END,
        quoted_at = CASE WHEN ${input.status} = 'asked' THEN NULL ELSE now() END,
        updated_by = ${actor}, updated_at = now()
      WHERE id = ${quoteId}`,
    ...(input.status === "asked"
      ? []
      : [
          sql`
            UPDATE enquiry_suppliers SET status = 'replied', replied_at = coalesce(replied_at, now()),
              follow_up_on = CASE WHEN EXISTS (SELECT 1 FROM enquiry_quotes q
                  WHERE q.enquiry_id = ${enquiryId} AND q.supplier_id = ${supplierId} AND q.status = 'asked')
                THEN follow_up_on ELSE NULL END,
              updated_at = now()
            WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId}`,
        ]),
    eventQuery(enquiryId, {
      type: "quote",
      side: "supplier",
      supplierId,
      note:
        input.status === "quoted"
          ? `${str(quote.product_name)}: ${input.price !== undefined ? `${input.currency} ${input.price}/${input.priceUnit}` : "price to follow"}${input.leadDays !== undefined ? ` · ${input.leadDays} days` : ""}`
          : input.status === "not_available"
            ? `${str(quote.product_name)}: not available`
            : `${str(quote.product_name)}: answer cleared`,
      actor,
      meta: { quoteId, status: input.status },
    }),
  ]);
  if (priced) {
    const [row] = await db.query(sql`SELECT status FROM enquiries WHERE id = ${enquiryId}`);
    if (row?.status === "registered" || row?.status === "sourcing")
      await setStage(db, enquiryId, "quotes_in", actor, {
        automatic: true,
        note: "First supplier price in",
      });
  }
  return true;
}

/** Chooses the price used in the buyer's quotation for a product (one per product). */
export async function selectQuote(
  db: Db,
  enquiryId: string,
  quoteId: string,
  selected: boolean,
  actor: string,
) {
  const [quote] = await db.query(sql`
    SELECT q.product_id, q.supplier_id, p.name AS product_name, s.name AS supplier_name
    FROM enquiry_quotes q JOIN enquiry_products p ON p.id = q.product_id JOIN suppliers s ON s.id = q.supplier_id
    WHERE q.id = ${quoteId} AND q.enquiry_id = ${enquiryId} AND q.status = 'quoted'`);
  if (!quote) return false;
  await db.batch([
    sql`UPDATE enquiry_quotes SET selected = FALSE WHERE product_id = ${quote.product_id} AND enquiry_id = ${enquiryId}`,
    ...(selected ? [sql`UPDATE enquiry_quotes SET selected = TRUE WHERE id = ${quoteId}`] : []),
    eventQuery(enquiryId, {
      type: "selected",
      side: "supplier",
      supplierId: String(quote.supplier_id),
      note: selected
        ? `${str(quote.supplier_name)} chosen for ${str(quote.product_name)}`
        : `Choice cleared for ${str(quote.product_name)}`,
      actor,
    }),
  ]);
  return true;
}

export async function setShortlisted(db: Db, enquiryId: string, supplierId: string, on: boolean) {
  const rows = await db.query(sql`
    UPDATE enquiry_suppliers SET shortlisted = ${on}, updated_at = now()
    WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId} RETURNING id`);
  return rows.length > 0;
}

/* ---------- Supplier follow-ups ---------- */

export async function setSupplierFollowUp(
  db: Db,
  enquiryId: string,
  supplierId: string,
  on: string | undefined,
  reason: string,
  actor: string,
) {
  const rows = await db.query(sql`
    UPDATE enquiry_suppliers SET follow_up_on = ${on ?? null}, follow_up_reason = ${on ? reason : ""}, updated_at = now()
    WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId} AND status <> 'removed' RETURNING id`);
  if (rows.length === 0) return false;
  await db.query(
    eventQuery(enquiryId, {
      type: "follow_up",
      side: "supplier",
      supplierId,
      note: on ? `Follow-up set for ${on}${reason ? ` · ${reason}` : ""}` : "Follow-up cleared",
      actor,
    }),
  );
  return true;
}

/**
 * The team chased a supplier: counts the follow-up and sets the next one. After the configured
 * number of follow-ups without a reply, the supplier is marked "No reply" instead.
 */
export async function chaseSupplier(
  db: Db,
  enquiryId: string,
  supplierId: string,
  actor: string,
  now = new Date(),
) {
  const settings = await getSettings(db);
  const [row] = await db.query(sql`
    SELECT follow_ups, status FROM enquiry_suppliers
    WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId}`);
  if (!row || row.status === "removed") return undefined;
  const count = Number(row.follow_ups ?? 0) + 1;
  if (count >= settings.noReplyAfter && row.status === "asked") {
    await markNoReply(db, enquiryId, supplierId, actor, count);
    return "no_reply" as const;
  }
  const next = addDays(todayIso(now), settings.supplierFollowUpDays);
  await db.batch([
    sql`UPDATE enquiry_suppliers SET follow_ups = ${count}, follow_up_on = ${next}, updated_at = now()
      WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId}`,
    eventQuery(enquiryId, {
      type: "follow_up",
      side: "supplier",
      supplierId,
      note: `Followed up (${count}) · next follow-up ${next}`,
      actor,
    }),
  ]);
  return "chased" as const;
}

export async function markNoReply(
  db: Db,
  enquiryId: string,
  supplierId: string,
  actor: string,
  followUps?: number,
) {
  const queries: Query[] = [
    sql`UPDATE enquiry_suppliers SET status = 'no_reply', follow_up_on = NULL,
        follow_ups = coalesce(${followUps ?? null}, follow_ups), updated_at = now()
      WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId}`,
    sql`UPDATE enquiry_quotes SET status = 'no_reply', updated_at = now()
      WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId} AND status = 'asked'`,
    eventQuery(enquiryId, {
      type: "no_reply",
      side: "supplier",
      supplierId,
      note: followUps ? `No reply after ${followUps} follow-ups` : "Marked as no reply",
      actor,
    }),
  ];
  await db.batch(queries);
}
