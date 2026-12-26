import { joinSql, sql, fragment, type Db, type Query, type Row } from "@/lib/admin/db";
import { validId } from "./enquiries";
import { fillCustomerFrom, syncContactsFromCompanies } from "./contacts";

/**
 * Customers (buyers) and referral partners (businesses that pass enquiries on to us). Enquiries
 * point to both; a customer is found by email first, then phone, then company name.
 */

export const customerTypes = [
  { id: "buyer", label: "Buyer" },
  { id: "referral_partner", label: "Referral partner" },
] as const;
export type CustomerType = (typeof customerTypes)[number]["id"];
export const isCustomerType = (v: unknown): v is CustomerType =>
  customerTypes.some((t) => t.id === v);
export const customerTypeLabel = (id: string) =>
  customerTypes.find((t) => t.id === id)?.label ?? id;

export interface CustomerInput {
  type: CustomerType;
  name: string;
  organisation: string;
  email: string;
  phone: string;
  city: string;
  gstin: string;
  notes: string;
}

export interface CustomerRecord extends CustomerInput {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerSummary extends CustomerRecord {
  enquiries: number;
  won: number;
  open: number;
  lastEnquiryAt?: Date;
  orderValue: number;
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

const toCustomer = (row: Row): CustomerRecord => ({
  id: String(row.id),
  type: row.type === "referral_partner" ? "referral_partner" : "buyer",
  name: str(row.name),
  organisation: str(row.organisation),
  email: str(row.email),
  phone: str(row.phone),
  city: str(row.city),
  gstin: str(row.gstin),
  notes: str(row.notes),
  createdAt: new Date(row.created_at as string),
  updatedAt: new Date(row.updated_at as string),
});

export const customerDisplayName = (c: Pick<CustomerInput, "name" | "organisation" | "email">) =>
  c.organisation || c.name || c.email || "Unnamed customer";

const digits = (phone: string) => phone.replace(/\D/g, "").slice(-10);

export interface CustomerFilter {
  type?: CustomerType;
  query?: string;
  limit?: number;
  offset?: number;
}

export async function listCustomers(
  db: Db,
  filter: CustomerFilter = {},
): Promise<{ rows: CustomerSummary[]; total: number; counts: Record<CustomerType, number> }> {
  const parts: Query[] = [sql`TRUE`];
  if (filter.type) parts.push(sql`c.type = ${filter.type}`);
  if (filter.query) {
    const like = `%${filter.query.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
    parts.push(sql`(c.name ILIKE ${like} OR c.organisation ILIKE ${like} OR c.email ILIKE ${like}
      OR c.phone ILIKE ${like} OR c.city ILIKE ${like} OR c.gstin ILIKE ${like})`);
  }
  const where = joinSql(parts, " AND ");
  const limit = Math.min(filter.limit ?? 50, 100_000);
  const [rows, [count], typeCounts] = await Promise.all([
    db.query(sql`
      SELECT c.*,
        (SELECT count(*) FROM enquiries e WHERE e.customer_id = c.id OR e.referrer_id = c.id) AS enquiries,
        (SELECT count(*) FROM enquiries e WHERE (e.customer_id = c.id OR e.referrer_id = c.id) AND e.status = 'won') AS won,
        (SELECT count(*) FROM enquiries e WHERE (e.customer_id = c.id OR e.referrer_id = c.id)
          AND e.status IN ('registered', 'sourcing', 'quotes_in', 'quoted')) AS open,
        (SELECT max(e.created_at) FROM enquiries e WHERE e.customer_id = c.id OR e.referrer_id = c.id) AS last_enquiry_at,
        (SELECT coalesce(sum(e.order_value), 0) FROM enquiries e WHERE e.customer_id = c.id AND e.status = 'won') AS order_value
      FROM customers c WHERE ${fragment(where)}
      ORDER BY last_enquiry_at DESC NULLS LAST, c.created_at DESC, c.id DESC
      LIMIT ${limit} OFFSET ${filter.offset ?? 0}`),
    db.query(sql`SELECT count(*)::int AS n FROM customers c WHERE ${fragment(where)}`),
    db.query(sql`SELECT type, count(*)::int AS n FROM customers GROUP BY type`),
  ]);
  const counts = { buyer: 0, referral_partner: 0 } as Record<CustomerType, number>;
  for (const row of typeCounts) if (isCustomerType(row.type)) counts[row.type] = Number(row.n);
  return {
    rows: rows.map((row) => ({
      ...toCustomer(row),
      enquiries: Number(row.enquiries ?? 0),
      won: Number(row.won ?? 0),
      open: Number(row.open ?? 0),
      lastEnquiryAt: row.last_enquiry_at ? new Date(row.last_enquiry_at as string) : undefined,
      orderValue: Number(row.order_value ?? 0),
    })),
    total: Number(count?.n ?? 0),
    counts,
  };
}

export async function getCustomer(db: Db, id: string): Promise<CustomerRecord | undefined> {
  if (!validId(id)) return undefined;
  const [row] = await db.query(sql`SELECT * FROM customers WHERE id = ${id}`);
  return row ? toCustomer(row) : undefined;
}

export async function createCustomer(db: Db, input: CustomerInput, actor: string) {
  const [row] = await db.query(sql`
    INSERT INTO customers (type, name, organisation, email, phone, city, gstin, notes, created_by)
    VALUES (${input.type}, ${input.name}, ${input.organisation}, ${input.email.toLowerCase()}, ${input.phone},
      ${input.city}, ${input.gstin}, ${input.notes}, ${actor})
    RETURNING id`);
  await syncContactsFromCompanies(db, "customer", [String(row!.id)]);
  return String(row!.id);
}

export async function updateCustomerRecord(db: Db, id: string, input: CustomerInput) {
  const rows = await db.query(sql`
    UPDATE customers SET type = ${input.type}, name = ${input.name}, organisation = ${input.organisation},
      email = ${input.email.toLowerCase()}, phone = ${input.phone}, city = ${input.city}, gstin = ${input.gstin},
      notes = ${input.notes}, updated_at = now()
    WHERE id = ${id} RETURNING id`);
  if (rows.length) await syncContactsFromCompanies(db, "customer", [id]);
  return rows.length > 0;
}

export async function deleteCustomer(db: Db, id: string) {
  await db.query(sql`DELETE FROM customers WHERE id = ${id}`);
}

/** An existing customer of this type with the same email, phone or company name. */
export async function findCustomer(
  db: Db,
  type: CustomerType,
  c: { email?: string; phone?: string; organisation?: string; name?: string },
): Promise<CustomerRecord | undefined> {
  const email = (c.email ?? "").trim().toLowerCase();
  if (email) {
    const [row] = await db.query(
      sql`SELECT * FROM customers WHERE type = ${type} AND lower(email) = ${email} LIMIT 1`,
    );
    if (row) return toCustomer(row);
    // One of the customer's other contacts.
    const [viaContact] = await db.query(sql`
      SELECT cu.* FROM contacts c JOIN customers cu ON cu.id = c.customer_id
      WHERE cu.type = ${type} AND lower(c.email) = ${email} ORDER BY c.is_primary DESC, c.id LIMIT 1`);
    if (viaContact) return toCustomer(viaContact);
  }
  const phone = digits(c.phone ?? "");
  if (phone.length === 10) {
    const [row] = await db.query(sql`
      SELECT * FROM customers WHERE type = ${type}
        AND right(regexp_replace(phone, '\\D', '', 'g'), 10) = ${phone} LIMIT 1`);
    if (row) return toCustomer(row);
  }
  const organisation = (c.organisation ?? "").trim();
  if (organisation.length >= 3 && !email) {
    const [row] = await db.query(sql`
      SELECT * FROM customers WHERE type = ${type} AND lower(organisation) = ${organisation.toLowerCase()}
      LIMIT 1`);
    if (row) return toCustomer(row);
  }
  return undefined;
}

/**
 * The customer for an enquiry: an existing one (empty fields filled in from the enquiry) or a new
 * one. Returns undefined when there is nothing to identify them by.
 */
export async function matchOrCreateCustomer(
  db: Db,
  type: CustomerType,
  c: { name?: string; organisation?: string; email?: string; phone?: string; city?: string },
  actor: string,
): Promise<string | undefined> {
  const input = {
    name: (c.name ?? "").trim(),
    organisation: (c.organisation ?? "").trim(),
    email: (c.email ?? "").trim().toLowerCase(),
    phone: (c.phone ?? "").trim(),
    city: (c.city ?? "").trim(),
  };
  if (!input.name && !input.organisation && !input.email && !input.phone) return undefined;
  const existing = await findCustomer(db, type, input);
  if (existing) {
    await db.query(sql`
      UPDATE customers SET
        name = CASE WHEN name = '' THEN ${input.name} ELSE name END,
        organisation = CASE WHEN organisation = '' THEN ${input.organisation} ELSE organisation END,
        email = CASE WHEN email = '' THEN ${input.email} ELSE email END,
        phone = CASE WHEN phone = '' THEN ${input.phone} ELSE phone END,
        city = CASE WHEN city = '' THEN ${input.city} ELSE city END,
        updated_at = now()
      WHERE id = ${existing.id}`);
    await syncContactsFromCompanies(db, "customer", [existing.id]);
    return existing.id;
  }
  try {
    return await createCustomer(db, { type, ...input, gstin: "", notes: "" }, actor);
  } catch {
    // Created at the same moment by someone else: use theirs.
    return (await findCustomer(db, type, input))?.id;
  }
}

/** Links an enquiry to its buyer and referrer, creating them when new. */
export async function linkEnquiryCustomers(
  db: Db,
  enquiryId: string,
  buyer: { name?: string; organisation?: string; email?: string; phone?: string; city?: string },
  referrer: { business: string; email: string } | undefined,
  actor: string,
  options: { joinCustomerId?: string } = {},
) {
  // Ticked "add as a contact of …": the person joins that buyer (blank details filled in).
  const join = options.joinCustomerId ? await getCustomer(db, options.joinCustomerId) : undefined;
  if (join)
    await fillCustomerFrom(
      db,
      join.id,
      {
        name: buyer.name ?? "",
        organisation: buyer.organisation ?? "",
        email: buyer.email ?? "",
        phone: buyer.phone ?? "",
        city: buyer.city,
      },
      actor,
    );
  const customerId = join ? join.id : await matchOrCreateCustomer(db, "buyer", buyer, actor);
  const referrerId = referrer
    ? await matchOrCreateCustomer(
        db,
        "referral_partner",
        { organisation: referrer.business, email: referrer.email },
        actor,
      )
    : undefined;
  // The enquiry stays with the person who sent it: their own contact entry at the customer, if
  // they are one (a colleague's enquiries are not mixed in).
  const email = (buyer.email ?? "").trim().toLowerCase();
  const [contact] =
    customerId && email
      ? await db.query(
          sql`SELECT id FROM contacts WHERE customer_id = ${customerId} AND lower(email) = ${email} LIMIT 1`,
        )
      : [];
  await db.query(sql`
    UPDATE enquiries SET customer_id = ${customerId ?? null}, referrer_id = ${referrerId ?? null},
      customer_contact_id = ${contact ? String(contact.id) : null}
    WHERE id = ${enquiryId}`);
  return { customerId, referrerId };
}

export interface CustomerEnquiry {
  reference: string;
  createdAt: Date;
  stage: string;
  role: "buyer" | "referrer";
  products: string;
  orderValue?: number;
  /** The person who sent it (their contact entry, or the name on the enquiry). */
  person: string;
}

export async function customerEnquiries(db: Db, id: string): Promise<CustomerEnquiry[]> {
  const rows = await db.query(sql`
    SELECT e.reference, e.created_at, e.status, e.order_value,
      CASE WHEN e.customer_id = ${id} THEN 'buyer' ELSE 'referrer' END AS role,
      (SELECT string_agg(p.name, ' · ' ORDER BY p.position) FROM enquiry_products p WHERE p.enquiry_id = e.id) AS products,
      coalesce(nullif(ct.name, ''), nullif(ct.email, ''), nullif(e.contact->>'name', ''), e.contact->>'email', '') AS person
    FROM enquiries e LEFT JOIN contacts ct ON ct.id = e.customer_contact_id
    WHERE e.customer_id = ${id} OR e.referrer_id = ${id}
    ORDER BY e.created_at DESC LIMIT 200`);
  return rows.map((row) => ({
    reference: str(row.reference),
    createdAt: new Date(row.created_at as string),
    stage: str(row.status),
    role: row.role === "referrer" ? "referrer" : "buyer",
    products: str(row.products),
    person: str(row.person),
    orderValue:
      row.order_value === null || row.order_value === undefined
        ? undefined
        : Number(row.order_value),
  }));
}

/** Customers whose email or company matches, for "Match to an existing customer". */
export async function searchCustomers(db: Db, q: string, type: CustomerType = "buyer") {
  const like = `%${q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
  const rows = await db.query(sql`
    SELECT * FROM customers WHERE type = ${type}
      AND (name ILIKE ${like} OR organisation ILIKE ${like} OR email ILIKE ${like})
    ORDER BY organisation, name LIMIT 20`);
  return rows.map(toCustomer);
}

/**
 * Website enquiries arrive without a customer link. Links up to 200 of them (oldest first, so
 * the newest details win), creating customers and referral partners as needed.
 */
export async function linkUnlinkedEnquiries(db: Db, actor = "system") {
  const rows = await db.query(sql`
    SELECT id, contact, referrer, deliver_to FROM enquiries
    WHERE customer_id IS NULL AND (coalesce(contact->>'email', '') <> '' OR coalesce(contact->>'phone', '') <> '')
      AND NOT EXISTS (SELECT 1 FROM enquiry_events v WHERE v.enquiry_id = enquiries.id AND v.type = 'customer_unlinked')
    ORDER BY created_at LIMIT 200`);
  for (const row of rows) {
    const contact = (
      typeof row.contact === "string" ? JSON.parse(row.contact) : row.contact
    ) as Record<string, string>;
    const referrer = (
      typeof row.referrer === "string" ? JSON.parse(row.referrer) : row.referrer
    ) as { business: string; email: string } | null;
    await linkEnquiryCustomers(
      db,
      String(row.id),
      { ...contact, city: str(row.deliver_to) },
      referrer?.business || referrer?.email ? referrer : undefined,
      actor,
    );
  }
}
