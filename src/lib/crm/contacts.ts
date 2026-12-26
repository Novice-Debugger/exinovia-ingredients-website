import { fragment, sql, type Db, type Query, type Row } from "@/lib/admin/db";

/**
 * Contact people (POCs) of supplier and customer companies, and finding the company a new
 * supplier, customer or person probably belongs to.
 *
 * The main contact's name, email and phone are also kept on the company row (suppliers.contact_name
 * / email / phone, customers.name / email / phone), and the supplier contacts copied on every price
 * request in suppliers.extra_emails, so the rest of the CRM reads them as before. Editing the
 * company form updates the contacts, and editing contacts updates the company row.
 */

export type OwnerKind = "supplier" | "customer";
export interface Owner {
  kind: OwnerKind;
  id: string;
}

export interface Contact {
  id: string;
  name: string;
  designation: string;
  email: string;
  phone: string;
  isPrimary: boolean;
  copyOnRfq: boolean;
}

export interface ContactInput {
  name: string;
  designation: string;
  email: string;
  phone: string;
  copyOnRfq?: boolean;
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

const toContact = (row: Row): Contact => ({
  id: String(row.id),
  name: str(row.name),
  designation: str(row.designation),
  email: str(row.email),
  phone: str(row.phone),
  isPrimary: row.is_primary === true,
  copyOnRfq: row.copy_on_rfq === true,
});

const ownerColumn = (kind: OwnerKind) =>
  fragment({ text: kind === "supplier" ? "supplier_id" : "customer_id", params: [] });

/* ---------- Domains and names ---------- */

/** Personal mail services: a shared domain here says nothing about the company. */
export const FREE_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "yahoo.in",
  "ymail.com",
  "rocketmail.com",
  "outlook.com",
  "outlook.in",
  "hotmail.com",
  "hotmail.co.in",
  "live.com",
  "live.in",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "protonmail.com",
  "proton.me",
  "zoho.com",
  "zohomail.in",
  "zohomail.com",
  "rediffmail.com",
  "rediff.com",
  "gmx.com",
  "gmx.net",
  "mail.com",
  "yandex.com",
  "yandex.ru",
  "inbox.com",
  "aim.com",
  "sify.com",
  "vsnl.net",
  "vsnl.com",
  "indiatimes.com",
  "in.com",
]);

/** The company domain of an email address, or undefined for personal mail services. */
export function emailDomain(email: string | undefined): string | undefined {
  const domain = str(email)
    .trim()
    .toLowerCase()
    .split("@")[1]
    ?.replace(/[>\s]+$/, "");
  if (!domain || !domain.includes(".") || FREE_DOMAINS.has(domain)) return undefined;
  return domain;
}

/** The domain of a website, e.g. "https://www.amsal.com/products" → "amsal.com". */
export function websiteDomain(website: string | undefined): string | undefined {
  const value = str(website).trim().toLowerCase();
  if (!value) return undefined;
  const host = value
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\d?\./, "")
    .split(/[/?#:]/)[0];
  if (!host || !host.includes(".") || FREE_DOMAINS.has(host)) return undefined;
  return host;
}

const COMPANY_WORDS =
  /\b(pvt|private|ltd|limited|llp|inc|co|company|corp|corporation|the|and|m\/s|ms|plc|gmbh|india|intl|international|enterprises?|industries|group)\b/g;

/** A company name reduced for comparison: "M/s Amsal Chem Pvt. Ltd." → "amsalchem". */
export function companyKey(name: string | undefined): string {
  return str(name)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[.,()'"-]/g, " ")
    .replace(COMPANY_WORDS, " ")
    .replace(/[^a-z0-9]+/g, "");
}

const phoneKey = (phone: string | undefined) => str(phone).replace(/\D/g, "").slice(-10);

/* ---------- Contacts ---------- */

export async function listContacts(db: Db, owner: Owner): Promise<Contact[]> {
  const rows = await db.query(sql`
    SELECT * FROM contacts WHERE ${ownerColumn(owner.kind)} = ${owner.id}
    ORDER BY is_primary DESC, name = '', name, email, id`);
  return rows.map(toContact);
}

export async function getContact(db: Db, id: string) {
  if (!/^\d{1,18}$/.test(id)) return undefined;
  const [row] = await db.query(sql`SELECT * FROM contacts WHERE id = ${id}`);
  if (!row) return undefined;
  const owner: Owner = row.supplier_id
    ? { kind: "supplier", id: String(row.supplier_id) }
    : { kind: "customer", id: String(row.customer_id) };
  return { ...toContact(row), owner };
}

/**
 * Adds a contact to a company. A contact with the same email there is updated instead (blank
 * values keep what is saved). The first contact becomes the main one.
 */
export async function addContact(
  db: Db,
  owner: Owner,
  input: ContactInput,
  actor: string,
): Promise<string> {
  const email = input.email.trim().toLowerCase();
  const col = ownerColumn(owner.kind);
  if (email) {
    const [existing] = await db.query(sql`
      SELECT id FROM contacts WHERE ${col} = ${owner.id} AND lower(email) = ${email}`);
    if (existing) {
      await db.query(sql`
        UPDATE contacts SET
          name = CASE WHEN ${input.name} = '' THEN name ELSE ${input.name} END,
          designation = CASE WHEN ${input.designation} = '' THEN designation ELSE ${input.designation} END,
          phone = CASE WHEN ${input.phone} = '' THEN phone ELSE ${input.phone} END,
          copy_on_rfq = copy_on_rfq OR ${input.copyOnRfq === true}
        WHERE id = ${existing.id}`);
      await syncCompanyFromContacts(db, owner);
      return String(existing.id);
    }
  }
  const name = input.name.trim().toLowerCase();
  if (!email && name) {
    // No email: the same name at this company is the same person.
    const [same] = await db.query(sql`
      SELECT id FROM contacts WHERE ${col} = ${owner.id} AND lower(name) = ${name}`);
    if (same) {
      await db.query(sql`
        UPDATE contacts SET phone = CASE WHEN phone = '' THEN ${input.phone.trim()} ELSE phone END,
          designation = CASE WHEN designation = '' THEN ${input.designation.trim()} ELSE designation END
        WHERE id = ${same.id}`);
      await syncCompanyFromContacts(db, owner);
      return String(same.id);
    }
  }
  const [{ n }] = (await db.query(
    sql`SELECT count(*)::int AS n FROM contacts WHERE ${col} = ${owner.id}`,
  )) as [{ n: number }];
  const [row] = await db.query(sql`
    INSERT INTO contacts (${col}, name, designation, email, phone, is_primary, copy_on_rfq, created_by)
    VALUES (${owner.id}, ${input.name.trim()}, ${input.designation.trim()}, ${email}, ${input.phone.trim()},
      ${Number(n) === 0}, ${input.copyOnRfq === true}, ${actor})
    RETURNING id`);
  await syncCompanyFromContacts(db, owner);
  return String(row!.id);
}

export async function updateContact(db: Db, id: string, input: ContactInput) {
  const contact = await getContact(db, id);
  if (!contact) return false;
  const email = input.email.trim().toLowerCase();
  const col = ownerColumn(contact.owner.kind);
  if (email) {
    const [clash] = await db.query(sql`
      SELECT id FROM contacts WHERE ${col} = ${contact.owner.id} AND lower(email) = ${email} AND id <> ${id}`);
    if (clash) throw new ContactError("Another contact of this company already has that email.");
  }
  await db.query(sql`
    UPDATE contacts SET name = ${input.name.trim()}, designation = ${input.designation.trim()},
      email = ${email}, phone = ${input.phone.trim()}, copy_on_rfq = ${input.copyOnRfq === true}
    WHERE id = ${id}`);
  await syncCompanyFromContacts(db, contact.owner);
  return true;
}

export class ContactError extends Error {}

/** Removes a contact; if it was the main one, the next contact becomes the main one. */
export async function removeContact(db: Db, id: string) {
  const contact = await getContact(db, id);
  if (!contact) return false;
  await db.query(sql`DELETE FROM contacts WHERE id = ${id}`);
  if (contact.isPrimary) {
    const col = ownerColumn(contact.owner.kind);
    await db.query(sql`
      UPDATE contacts SET is_primary = TRUE WHERE id = (
        SELECT id FROM contacts WHERE ${col} = ${contact.owner.id} ORDER BY email = '', id LIMIT 1)`);
  }
  await syncCompanyFromContacts(db, contact.owner, { cleared: contact.isPrimary });
  return true;
}

export async function setPrimaryContact(db: Db, id: string) {
  const contact = await getContact(db, id);
  if (!contact) return false;
  const col = ownerColumn(contact.owner.kind);
  await db.batch([
    sql`UPDATE contacts SET is_primary = FALSE WHERE ${col} = ${contact.owner.id}`,
    sql`UPDATE contacts SET is_primary = TRUE WHERE id = ${id}`,
  ]);
  await syncCompanyFromContacts(db, contact.owner);
  return true;
}

/** Keeps the company row's main contact (and a supplier's copy list) in step with its contacts. */
async function syncCompanyFromContacts(db: Db, owner: Owner, options: { cleared?: boolean } = {}) {
  const contacts = await listContacts(db, owner);
  const main = contacts.find((c) => c.isPrimary);
  if (owner.kind === "supplier") {
    const copies = contacts
      .filter((c) => !c.isPrimary && c.copyOnRfq && c.email)
      .map((c) => c.email)
      .join(", ");
    if (main || options.cleared)
      await db.query(sql`
        UPDATE suppliers SET contact_name = ${main?.name ?? ""}, email = ${main?.email ?? ""},
          phone = ${main?.phone ?? ""}, extra_emails = ${copies}, updated_at = now()
        WHERE id = ${owner.id}`);
    else
      await db.query(
        sql`UPDATE suppliers SET extra_emails = ${copies}, updated_at = now() WHERE id = ${owner.id}`,
      );
  } else if (main || options.cleared) {
    await db.query(sql`
      UPDATE customers SET name = ${main?.name ?? ""}, email = ${main?.email ?? ""},
        phone = ${main?.phone ?? ""}, updated_at = now()
      WHERE id = ${owner.id}`);
  }
}

/**
 * The other way round: after the company form, a supplier import or a customer import changed the
 * main contact on the company row, the main contact (and a supplier's copy list) follows.
 */
export async function syncContactsFromCompanies(
  db: Db,
  kind: OwnerKind,
  ids?: string[],
): Promise<void> {
  const only = (alias: string) =>
    ids
      ? fragment(sql`AND ${fragment({ text: `${alias}.id`, params: [] })} = ANY (${ids}::bigint[])`)
      : fragment({ text: "", params: [] });
  if (ids && ids.length === 0) return;
  const queries: Query[] =
    kind === "supplier"
      ? [
          // Another contact with the main email gives way to the main contact.
          sql`DELETE FROM contacts d USING suppliers s
            WHERE d.supplier_id = s.id AND NOT d.is_primary AND s.email <> ''
              AND lower(d.email) = lower(trim(s.email)) ${only("s")}`,
          sql`UPDATE contacts c SET name = s.contact_name, email = lower(trim(s.email)), phone = s.phone
            FROM suppliers s
            WHERE c.supplier_id = s.id AND c.is_primary ${only("s")}
              AND (c.name, c.email, c.phone) IS DISTINCT FROM (s.contact_name, lower(trim(s.email)), s.phone)`,
          sql`INSERT INTO contacts (supplier_id, name, email, phone, is_primary, created_by)
            SELECT s.id, s.contact_name, lower(trim(s.email)), s.phone, TRUE, 'company form'
            FROM suppliers s
            WHERE (s.contact_name <> '' OR s.email <> '' OR s.phone <> '') ${only("s")}
              AND NOT EXISTS (SELECT 1 FROM contacts c WHERE c.supplier_id = s.id AND c.is_primary)`,
          sql`INSERT INTO contacts (supplier_id, email, copy_on_rfq, created_by)
            SELECT DISTINCT s.id, lower(trim(e.address)), TRUE, 'company form'
            FROM suppliers s
            CROSS JOIN LATERAL unnest(string_to_array(regexp_replace(s.extra_emails, '[;\\s]+', ',', 'g'), ',')) AS e(address)
            WHERE trim(e.address) <> '' AND lower(trim(e.address)) <> lower(trim(s.email)) ${only("s")}
            ON CONFLICT (supplier_id, lower(email)) WHERE supplier_id IS NOT NULL AND email <> ''
            DO UPDATE SET copy_on_rfq = TRUE`,
          sql`UPDATE contacts c SET copy_on_rfq = FALSE FROM suppliers s
            WHERE c.supplier_id = s.id AND c.copy_on_rfq AND NOT c.is_primary ${only("s")}
              AND NOT (lower(c.email) = ANY (string_to_array(regexp_replace(lower(s.extra_emails), '[;\\s]+', ',', 'g'), ',')))`,
        ]
      : [
          sql`DELETE FROM contacts d USING customers s
            WHERE d.customer_id = s.id AND NOT d.is_primary AND s.email <> ''
              AND lower(d.email) = lower(trim(s.email)) ${only("s")}`,
          sql`UPDATE contacts c SET name = s.name, email = lower(trim(s.email)), phone = s.phone
            FROM customers s
            WHERE c.customer_id = s.id AND c.is_primary ${only("s")}
              AND (c.name, c.email, c.phone) IS DISTINCT FROM (s.name, lower(trim(s.email)), s.phone)`,
          sql`INSERT INTO contacts (customer_id, name, email, phone, is_primary, created_by)
            SELECT s.id, s.name, lower(trim(s.email)), s.phone, TRUE, 'company form'
            FROM customers s
            WHERE (s.name <> '' OR s.email <> '' OR s.phone <> '') ${only("s")}
              AND NOT EXISTS (SELECT 1 FROM contacts c WHERE c.customer_id = s.id AND c.is_primary)`,
        ];
  await db.batch(queries);
}

/** The company a person's email belongs to: any contact of a supplier or customer. */
export async function contactByEmail(db: Db, email: string, kind: OwnerKind) {
  const address = email.trim().toLowerCase();
  if (!address) return undefined;
  const [row] = await db.query(
    kind === "supplier"
      ? sql`SELECT c.id, c.supplier_id AS owner FROM contacts c JOIN suppliers s ON s.id = c.supplier_id
          WHERE lower(c.email) = ${address} ORDER BY s.status = 'active' DESC, c.is_primary DESC, c.id LIMIT 1`
      : sql`SELECT c.id, c.customer_id AS owner FROM contacts c JOIN customers s ON s.id = c.customer_id
          WHERE lower(c.email) = ${address} ORDER BY s.type = 'buyer' DESC, c.is_primary DESC, c.id LIMIT 1`,
  );
  return row ? { contactId: String(row.id), ownerId: String(row.owner) } : undefined;
}

/* ---------- Probably the same company ---------- */

export interface MatchInput {
  name?: string;
  emails?: string[];
  website?: string;
  gstin?: string;
  phones?: string[];
}

export interface CompanyMatch {
  kind: OwnerKind;
  id: string;
  name: string;
  /** e.g. "email domain amsal.com", "GSTIN", "same company name". */
  reasons: string[];
  /** Same email, GSTIN, website or email domain; otherwise only phone or a similar name. */
  strong: boolean;
  /** A line to tell them apart: main email and city. */
  detail: string;
}

interface Company {
  id: string;
  /** Customers: buyer or referral_partner. */
  type: string;
  name: string;
  detail: string;
  emails: Set<string>;
  domains: Set<string>;
  gstin: string;
  phones: Set<string>;
  key: string;
}

async function companies(db: Db, kind: OwnerKind): Promise<Company[]> {
  const rows = await db.query(
    kind === "supplier"
      ? sql`
        SELECT s.id, s.name, s.email, s.website, s.gstin, s.phone, s.city, s.extra_emails,
          coalesce(array_agg(c.email) FILTER (WHERE c.email <> ''), '{}') AS contact_emails,
          coalesce(array_agg(c.phone) FILTER (WHERE c.phone <> ''), '{}') AS contact_phones
        FROM suppliers s LEFT JOIN contacts c ON c.supplier_id = s.id
        GROUP BY s.id ORDER BY s.id`
      : sql`
        SELECT s.id, coalesce(nullif(s.organisation, ''), s.name) AS name, s.email, '' AS website,
          s.gstin, s.phone, s.city, '' AS extra_emails, s.type,
          coalesce(array_agg(c.email) FILTER (WHERE c.email <> ''), '{}') AS contact_emails,
          coalesce(array_agg(c.phone) FILTER (WHERE c.phone <> ''), '{}') AS contact_phones
        FROM customers s LEFT JOIN contacts c ON c.customer_id = s.id
        GROUP BY s.id ORDER BY s.id`,
  );
  return rows.map((row) => {
    const emails = new Set(
      [
        str(row.email),
        ...str(row.extra_emails).split(/[,;\s]+/),
        ...(row.contact_emails as string[]),
      ]
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean),
    );
    const domains = new Set<string>();
    for (const e of emails) {
      const d = emailDomain(e);
      if (d) domains.add(d);
    }
    const site = websiteDomain(str(row.website));
    if (site) domains.add(site);
    const phones = new Set(
      [str(row.phone), ...(row.contact_phones as string[])]
        .map(phoneKey)
        .filter((p) => p.length === 10),
    );
    const typeLabel =
      kind === "customer" ? (row.type === "referral_partner" ? "Referral partner" : "Buyer") : "";
    return {
      id: String(row.id),
      type: str(row.type),
      name: str(row.name) || str(row.email) || "Unnamed",
      detail: [typeLabel, str(row.email), str(row.city)].filter(Boolean).join(" · "),
      emails,
      domains,
      gstin: str(row.gstin).toUpperCase(),
      phones,
      key: companyKey(str(row.name)),
    };
  });
}

function compare(
  a: { emails: Set<string>; domains: Set<string>; gstin: string; phones: Set<string>; key: string },
  b: Company,
) {
  const reasons: string[] = [];
  let strong = false;
  const sameEmail = [...a.emails].find((e) => b.emails.has(e));
  if (sameEmail) {
    reasons.push(`same email ${sameEmail}`);
    strong = true;
  }
  if (a.gstin && a.gstin === b.gstin) {
    reasons.push("same GSTIN");
    strong = true;
  }
  const domain = [...a.domains].find((d) => b.domains.has(d));
  if (domain && !sameEmail) {
    reasons.push(`same domain ${domain}`);
    strong = true;
  }
  if ([...a.phones].some((p) => b.phones.has(p))) reasons.push("same phone number");
  if (
    a.key.length >= 4 &&
    b.key.length >= 4 &&
    (a.key === b.key ||
      (Math.min(a.key.length, b.key.length) >= 6 &&
        (a.key.includes(b.key) || b.key.includes(a.key))))
  )
    reasons.push(a.key === b.key ? "same company name" : "similar company name");
  return { reasons, strong };
}

function probe(input: MatchInput) {
  const emails = new Set((input.emails ?? []).map((e) => e.trim().toLowerCase()).filter(Boolean));
  const domains = new Set<string>();
  for (const e of emails) {
    const d = emailDomain(e);
    if (d) domains.add(d);
  }
  const site = websiteDomain(input.website);
  if (site) domains.add(site);
  return {
    emails,
    domains,
    gstin: str(input.gstin).trim().toUpperCase(),
    phones: new Set((input.phones ?? []).map(phoneKey).filter((p) => p.length === 10)),
    key: companyKey(input.name),
  };
}

/** Companies that are probably the one being added, strongest first. */
export async function findCompanyMatches(
  db: Db,
  kind: OwnerKind,
  input: MatchInput,
  excludeId?: string,
): Promise<CompanyMatch[]> {
  const p = probe(input);
  if (!p.emails.size && !p.domains.size && !p.gstin && !p.phones.size && p.key.length < 4)
    return [];
  const found: CompanyMatch[] = [];
  for (const c of await companies(db, kind)) {
    if (c.id === excludeId) continue;
    const { reasons, strong } = compare(p, c);
    if (reasons.length)
      found.push({ kind, id: c.id, name: c.name, reasons, strong, detail: c.detail });
  }
  return found
    .sort((a, b) => Number(b.strong) - Number(a.strong) || b.reasons.length - a.reasons.length)
    .slice(0, 5);
}

/**
 * Company email domains already known, e.g. "amsal.com" → the supplier or customer it belongs to.
 * For customers the key is "type:domain", as buyers and referral partners are kept apart.
 */
export async function knownDomains(db: Db, kind: OwnerKind) {
  const map = new Map<string, { id: string; name: string }>();
  for (const c of await companies(db, kind))
    for (const d of c.domains) {
      const key = kind === "customer" ? `${c.type}:${d}` : d;
      if (!map.has(key)) map.set(key, { id: c.id, name: c.name });
    }
  return map;
}

/** The known company for a new person's email, when its domain is already on record. */
export async function companyForEmail(
  db: Db,
  kind: OwnerKind,
  email: string,
  type?: string,
): Promise<{ id: string; name: string; domain: string } | undefined> {
  const domain = emailDomain(email);
  if (!domain) return undefined;
  const found = (await knownDomains(db, kind)).get(
    kind === "customer" ? `${type ?? "buyer"}:${domain}` : domain,
  );
  return found ? { ...found, domain } : undefined;
}

export interface DuplicatePair {
  a: CompanyMatch;
  b: CompanyMatch;
  reasons: string[];
  strong: boolean;
}

/** Pairs of companies that are probably the same, for "Possible duplicates". */
export async function possibleDuplicates(db: Db, kind: OwnerKind): Promise<DuplicatePair[]> {
  const all = await companies(db, kind);
  const pairs: DuplicatePair[] = [];
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const { reasons, strong } = compare(all[i]!, all[j]!);
      if (!reasons.length) continue;
      const card = (c: Company): CompanyMatch => ({
        kind,
        id: c.id,
        name: c.name,
        reasons,
        strong,
        detail: c.detail,
      });
      pairs.push({ a: card(all[i]!), b: card(all[j]!), reasons, strong });
    }
  return pairs
    .sort((x, y) => Number(y.strong) - Number(x.strong) || y.reasons.length - x.reasons.length)
    .slice(0, 200);
}

/* ---------- Merging two records of the same company ---------- */

/**
 * Merges a duplicate supplier into the one kept: its contacts, ingredients, enquiries, price
 * requests, emails and quotations move across (where both have the same entry, the kept one's
 * stays), blank details are filled in from it, and the duplicate is removed.
 */
export async function mergeSuppliers(db: Db, keepId: string, dropId: string, actor: string) {
  if (keepId === dropId) throw new ContactError("Choose two different suppliers.");
  const [keep, drop] = await Promise.all([
    db.query(sql`SELECT id FROM suppliers WHERE id = ${keepId}`),
    db.query(sql`SELECT id FROM suppliers WHERE id = ${dropId}`),
  ]);
  if (!keep.length || !drop.length)
    throw new ContactError("One of these suppliers is no longer here.");
  await db.batch([
    // Blank details on the kept supplier are filled in from the duplicate.
    sql`UPDATE suppliers k SET
        contact_name = CASE WHEN k.contact_name = '' THEN d.contact_name ELSE k.contact_name END,
        email = CASE WHEN k.email = '' THEN d.email ELSE k.email END,
        phone = CASE WHEN k.phone = '' THEN d.phone ELSE k.phone END,
        website = CASE WHEN k.website = '' THEN d.website ELSE k.website END,
        gstin = CASE WHEN k.gstin = '' THEN d.gstin ELSE k.gstin END,
        address = CASE WHEN k.address = '' THEN d.address ELSE k.address END,
        city = CASE WHEN k.city = '' THEN d.city ELSE k.city END,
        state = CASE WHEN k.state = '' THEN d.state ELSE k.state END,
        country = CASE WHEN k.country = '' THEN d.country ELSE k.country END,
        payment_terms = CASE WHEN k.payment_terms = '' THEN d.payment_terms ELSE k.payment_terms END,
        certifications = (SELECT coalesce(array_agg(DISTINCT x), '{}') FROM unnest(k.certifications || d.certifications) x),
        rating = coalesce(k.rating, d.rating),
        notes = trim(both E'\\n' FROM k.notes || CASE WHEN d.notes <> '' AND d.notes <> k.notes THEN E'\\n' || d.notes ELSE '' END),
        updated_by = ${actor}, updated_at = now()
      FROM suppliers d WHERE k.id = ${keepId} AND d.id = ${dropId}`,
    // Contacts: the duplicate's people join the kept supplier (none becomes the main one).
    sql`DELETE FROM contacts d WHERE d.supplier_id = ${dropId} AND d.email <> ''
      AND EXISTS (SELECT 1 FROM contacts k WHERE k.supplier_id = ${keepId} AND lower(k.email) = lower(d.email))`,
    sql`UPDATE contacts SET supplier_id = ${keepId}, is_primary = FALSE WHERE supplier_id = ${dropId}`,
    // Ingredients offered.
    sql`DELETE FROM supplier_ingredients d WHERE d.supplier_id = ${dropId}
      AND EXISTS (SELECT 1 FROM supplier_ingredients k WHERE k.supplier_id = ${keepId}
        AND k.ingredient_key = d.ingredient_key AND k.grade = d.grade)`,
    sql`UPDATE supplier_ingredients SET supplier_id = ${keepId} WHERE supplier_id = ${dropId}`,
    // Enquiries: where both were on the same enquiry, the kept supplier's entry stays.
    sql`DELETE FROM enquiry_quotes d WHERE d.supplier_id = ${dropId}
      AND EXISTS (SELECT 1 FROM enquiry_quotes k WHERE k.supplier_id = ${keepId} AND k.product_id = d.product_id)`,
    sql`UPDATE enquiry_quotes SET supplier_id = ${keepId} WHERE supplier_id = ${dropId}`,
    sql`DELETE FROM enquiry_suppliers d WHERE d.supplier_id = ${dropId}
      AND EXISTS (SELECT 1 FROM enquiry_suppliers k WHERE k.supplier_id = ${keepId} AND k.enquiry_id = d.enquiry_id)`,
    sql`UPDATE enquiry_suppliers SET supplier_id = ${keepId} WHERE supplier_id = ${dropId}`,
    sql`UPDATE enquiry_events SET supplier_id = ${keepId} WHERE supplier_id = ${dropId}`,
    sql`DELETE FROM rfq_recipients d WHERE d.supplier_id = ${dropId}
      AND EXISTS (SELECT 1 FROM rfq_recipients k WHERE k.supplier_id = ${keepId} AND k.rfq_id = d.rfq_id)`,
    sql`UPDATE rfq_recipients SET supplier_id = ${keepId} WHERE supplier_id = ${dropId}`,
    sql`UPDATE emails SET supplier_id = ${keepId} WHERE supplier_id = ${dropId}`,
    sql`UPDATE quotation_lines SET supplier_id = ${keepId} WHERE supplier_id = ${dropId}`,
    sql`DELETE FROM suppliers WHERE id = ${dropId}`,
  ]);
  await syncContactsFromCompanies(db, "supplier", [keepId]);
  await syncCompanyFromContacts(db, { kind: "supplier", id: keepId });
}

/**
 * Merges a duplicate customer into the one kept: its contacts, enquiries (each still linked to the
 * person who started it) and emails move across, blank details are filled in, and the duplicate
 * is removed.
 */
export async function mergeCustomers(db: Db, keepId: string, dropId: string, actor: string) {
  if (keepId === dropId) throw new ContactError("Choose two different customers.");
  const [keep, drop] = await Promise.all([
    db.query(sql`SELECT id FROM customers WHERE id = ${keepId}`),
    db.query(sql`SELECT id FROM customers WHERE id = ${dropId}`),
  ]);
  if (!keep.length || !drop.length)
    throw new ContactError("One of these customers is no longer here.");
  const [d] = await db.query(sql`SELECT * FROM customers WHERE id = ${dropId}`);
  const v = (key: string) => str(d![key]);
  await db.batch([
    // A person on both: the enquiries point at the kept contact.
    sql`UPDATE enquiries e SET customer_contact_id = k.id
      FROM contacts d JOIN contacts k ON k.customer_id = ${keepId} AND lower(k.email) = lower(d.email)
      WHERE d.customer_id = ${dropId} AND d.email <> '' AND e.customer_contact_id = d.id`,
    sql`DELETE FROM contacts d WHERE d.customer_id = ${dropId} AND d.email <> ''
      AND EXISTS (SELECT 1 FROM contacts k WHERE k.customer_id = ${keepId} AND lower(k.email) = lower(d.email))`,
    sql`UPDATE contacts SET customer_id = ${keepId}, is_primary = FALSE WHERE customer_id = ${dropId}`,
    sql`UPDATE enquiries SET customer_id = ${keepId} WHERE customer_id = ${dropId}`,
    sql`UPDATE enquiries SET referrer_id = ${keepId} WHERE referrer_id = ${dropId}`,
    sql`UPDATE emails SET customer_id = ${keepId} WHERE customer_id = ${dropId}`,
    sql`DELETE FROM customers WHERE id = ${dropId}`,
    // Once the duplicate is gone (an email belongs to one customer of each type), blank details on
    // the kept customer are filled in from it.
    sql`UPDATE customers k SET
        name = CASE WHEN k.name = '' THEN ${v("name")} ELSE k.name END,
        organisation = CASE WHEN k.organisation = '' THEN ${v("organisation")} ELSE k.organisation END,
        email = CASE WHEN k.email = '' AND NOT EXISTS (SELECT 1 FROM customers o WHERE o.id <> k.id
          AND o.type = k.type AND lower(o.email) = lower(${v("email")})) THEN ${v("email")} ELSE k.email END,
        phone = CASE WHEN k.phone = '' THEN ${v("phone")} ELSE k.phone END,
        city = CASE WHEN k.city = '' THEN ${v("city")} ELSE k.city END,
        gstin = CASE WHEN k.gstin = '' THEN ${v("gstin")} ELSE k.gstin END,
        notes = trim(both E'\\n' FROM k.notes || CASE WHEN ${v("notes")} <> '' AND ${v("notes")} <> k.notes
          THEN E'\\n' || ${v("notes")} ELSE '' END),
        updated_at = now()
      WHERE k.id = ${keepId}`,
  ]);
  await syncContactsFromCompanies(db, "customer", [keepId]);
  await syncCompanyFromContacts(db, { kind: "customer", id: keepId });
  void actor;
}

/** People on a customer's enquiries who are not among its contacts yet (to add with a click). */
export async function enquiryPeopleNotInContacts(db: Db, customerId: string) {
  const rows = await db.query(sql`
    SELECT lower(e.contact->>'email') AS email, max(e.contact->>'name') AS name,
      max(e.contact->>'phone') AS phone, count(*)::int AS enquiries
    FROM enquiries e
    WHERE e.customer_id = ${customerId} AND coalesce(e.contact->>'email', '') <> ''
      AND NOT EXISTS (SELECT 1 FROM contacts c WHERE c.customer_id = ${customerId}
        AND lower(c.email) = lower(e.contact->>'email'))
    GROUP BY lower(e.contact->>'email')
    ORDER BY count(*) DESC LIMIT 20`);
  return rows.map((r) => ({
    email: str(r.email),
    name: str(r.name),
    phone: str(r.phone),
    enquiries: Number(r.enquiries ?? 0),
  }));
}

/* ---------- Adding to a company already here ---------- */

export interface SupplierDetails {
  contactName: string;
  email: string;
  extraEmails?: string;
  phone: string;
  website?: string;
  gstin?: string;
  address?: string;
  city?: string;
  state?: string;
  paymentTerms?: string;
  certifications?: string[];
  notes?: string;
}

/**
 * "Add to this supplier" after a match was confirmed: the supplier's blank details are filled in
 * (nothing saved is overwritten), and the person becomes one of its contacts.
 */
export async function fillSupplierFrom(db: Db, id: string, input: SupplierDetails, actor: string) {
  const blank = (column: string, value: string | undefined) =>
    sql`${fragment({ text: column, params: [] })} = CASE WHEN ${fragment({ text: column, params: [] })} = '' THEN ${(value ?? "").trim()} ELSE ${fragment({ text: column, params: [] })} END`;
  await db.query(sql`
    UPDATE suppliers SET
      ${fragment(blank("website", input.website))},
      ${fragment(blank("gstin", (input.gstin ?? "").toUpperCase()))},
      ${fragment(blank("address", input.address))},
      ${fragment(blank("city", input.city))},
      ${fragment(blank("state", input.state))},
      ${fragment(blank("payment_terms", input.paymentTerms))},
      certifications = ARRAY(SELECT DISTINCT c FROM unnest(certifications || ${input.certifications ?? []}::text[]) AS c ORDER BY c),
      notes = CASE WHEN ${input.notes ?? ""} = '' OR position(${input.notes ?? ""} IN notes) > 0 THEN notes
        WHEN notes = '' THEN ${input.notes ?? ""} ELSE notes || E'\n' || ${input.notes ?? ""} END,
      updated_by = ${actor}, updated_at = now()
    WHERE id = ${id}`);
  const owner: Owner = { kind: "supplier", id };
  if (input.contactName.trim() || input.email.trim() || input.phone.trim())
    await addContact(
      db,
      owner,
      { name: input.contactName, designation: "", email: input.email, phone: input.phone },
      actor,
    );
  for (const extra of (input.extraEmails ?? "").split(/[,;\s]+/).filter((e) => e.includes("@")))
    await addContact(
      db,
      owner,
      { name: "", designation: "", email: extra, phone: "", copyOnRfq: true },
      actor,
    );
}

/** "Add to this customer": blank details filled in, and the person added as a contact. */
export async function fillCustomerFrom(
  db: Db,
  id: string,
  input: {
    name: string;
    organisation: string;
    email: string;
    phone: string;
    city?: string;
    gstin?: string;
    notes?: string;
  },
  actor: string,
) {
  await db.query(sql`
    UPDATE customers SET
      organisation = CASE WHEN organisation = '' THEN ${input.organisation.trim()} ELSE organisation END,
      city = CASE WHEN city = '' THEN ${(input.city ?? "").trim()} ELSE city END,
      gstin = CASE WHEN gstin = '' THEN ${(input.gstin ?? "").trim().toUpperCase()} ELSE gstin END,
      notes = CASE WHEN ${input.notes ?? ""} = '' OR position(${input.notes ?? ""} IN notes) > 0 THEN notes
        WHEN notes = '' THEN ${input.notes ?? ""} ELSE notes || E'\n' || ${input.notes ?? ""} END,
      updated_at = now()
    WHERE id = ${id}`);
  if (input.name.trim() || input.email.trim() || input.phone.trim())
    await addContact(
      db,
      { kind: "customer", id },
      { name: input.name, designation: "", email: input.email, phone: input.phone },
      actor,
    );
}

/**
 * The choice made in the "may already be here" pop-up, sent with the form again: "" (not asked
 * yet), "new" (a different company) or the id of the company to add to.
 */
export function readMatchDecision(data: FormData): string {
  const value = String(data.get("matchDecision") ?? "");
  return value === "new" || /^\d{1,18}$/.test(value) ? value : "";
}

/**
 * Before a new supplier or customer is saved: companies already here that it probably is. Returns
 * them to ask (`ask`), unless the form already carries the answer from the pop-up: "new" → create
 * (`into` undefined); an id → add to that company (`into`).
 */
export async function matchStep(
  db: Db,
  kind: OwnerKind,
  data: FormData,
  input: MatchInput,
): Promise<{ ask: CompanyMatch[] } | { into?: string }> {
  const decision = readMatchDecision(data);
  if (decision === "new") return {};
  if (decision) {
    const [row] = await db.query(
      kind === "supplier"
        ? sql`SELECT id FROM suppliers WHERE id = ${decision}`
        : sql`SELECT id FROM customers WHERE id = ${decision}`,
    );
    return row ? { into: decision } : {};
  }
  const matches = await findCompanyMatches(db, kind, input);
  return matches.length ? { ask: matches } : {};
}

/** The details of a supplier form to look for matches with. */
export const supplierProbe = (input: {
  name: string;
  email: string;
  extraEmails?: string;
  website?: string;
  gstin?: string;
  phone: string;
}): MatchInput => ({
  name: input.name,
  emails: [input.email, ...(input.extraEmails ?? "").split(/[,;\s]+/)],
  website: input.website,
  gstin: input.gstin,
  phones: [input.phone],
});
