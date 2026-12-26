import { fragment, joinSql, sql, type Db, type Query, type Row } from "./db";
import type { ResolvedIngredient } from "./ingredient-match";
import { syncContactsFromCompanies } from "@/lib/crm/contacts";
import {
  clean,
  currencies,
  EMAIL_PATTERN,
  GSTIN_PATTERN,
  priceUnits,
  splitEmails,
  supplierStatuses,
  supplierTypes,
  type SupplierStatus,
  type SupplierType,
} from "./supplier-values";

/**
 * The supplier and manufacturer database: suppliers, and the ingredients each one offers with
 * price, minimum order, lead time and grade. No Next.js imports, so it is tested against PGlite.
 */

export interface SupplierInput {
  name: string;
  type: SupplierType;
  status: SupplierStatus;
  contactName: string;
  email: string;
  /** More addresses to copy on requests for quotation, separated by commas. */
  extraEmails: string;
  phone: string;
  website: string;
  gstin: string;
  address: string;
  city: string;
  state: string;
  country: string;
  certifications: string[];
  rating?: number;
  paymentTerms: string;
  notes: string;
}

export interface Supplier extends SupplierInput {
  id: string;
  createdBy: string;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IngredientTerms {
  grade: string;
  price?: number;
  currency: string;
  priceUnit: string;
  moqKg?: number;
  leadTimeDays?: number;
  notes: string;
}

export interface SupplierIngredient extends IngredientTerms {
  id: string;
  key: string;
  slug?: string;
  name: string;
  updatedAt: Date;
}

export interface SupplierSummary extends Supplier {
  ingredientCount: number;
  /** A few ingredient names, or with an ingredient filter, the matching offers. */
  preview: string[];
  matches: SupplierIngredient[];
}

export interface SupplierFilter {
  /** Name, contact, email, phone, GSTIN or notes. */
  query?: string;
  /** City, state or country. */
  location?: string;
  ingredient?: ResolvedIngredient;
  type?: string;
  status?: string;
  certification?: string;
  minRating?: number;
  limit?: number;
}

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const num = (v: unknown) => (v === null || v === undefined || v === "" ? undefined : Number(v));

const toSupplier = (row: Row): Supplier => ({
  id: String(row.id),
  name: str(row.name),
  type: (supplierTypes.find((t) => t.id === row.type)?.id ?? "other") as SupplierType,
  status: (supplierStatuses.find((s) => s.id === row.status)?.id ?? "active") as SupplierStatus,
  contactName: str(row.contact_name),
  email: str(row.email),
  extraEmails: str(row.extra_emails),
  phone: str(row.phone),
  website: str(row.website),
  gstin: str(row.gstin),
  address: str(row.address),
  city: str(row.city),
  state: str(row.state),
  country: str(row.country),
  certifications: (row.certifications as string[] | null) ?? [],
  rating: num(row.rating),
  paymentTerms: str(row.payment_terms),
  notes: str(row.notes),
  createdBy: str(row.created_by),
  updatedBy: str(row.updated_by),
  createdAt: new Date(row.created_at as string),
  updatedAt: new Date(row.updated_at as string),
});

const toIngredient = (row: Row): SupplierIngredient => ({
  id: String(row.id),
  key: str(row.ingredient_key),
  slug: (row.product_slug as string | null) ?? undefined,
  name: str(row.ingredient_name),
  grade: str(row.grade),
  price: num(row.price),
  currency: str(row.currency) || "INR",
  priceUnit: str(row.price_unit) || "kg",
  moqKg: num(row.moq_kg),
  leadTimeDays: num(row.lead_time_days),
  notes: str(row.notes),
  updatedAt: new Date(row.updated_at as string),
});

/** Escapes LIKE wildcards so a search for "50%" means the text "50%". */
const contains = (value: string) => `%${value.toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** SQL condition on supplier_ingredients `i` for an ingredient filter. */
function ingredientCondition(ingredient: ResolvedIngredient): Query {
  return ingredient.slug
    ? sql`(i.ingredient_key = ${ingredient.key} OR lower(i.ingredient_name) LIKE ${contains(ingredient.name)})`
    : sql`lower(i.ingredient_name) LIKE ${contains(ingredient.name)}`;
}

export async function listSuppliers(
  db: Db,
  filter: SupplierFilter = {},
): Promise<SupplierSummary[]> {
  const where: Query[] = [sql`TRUE`];
  if (filter.query)
    where.push(
      sql`lower(concat_ws(' ', s.name, s.contact_name, s.email, s.extra_emails, s.phone, s.gstin, s.website, s.notes)) LIKE ${contains(filter.query)}`,
    );
  if (filter.location)
    where.push(
      sql`lower(concat_ws(' ', s.city, s.state, s.country, s.address)) LIKE ${contains(filter.location)}`,
    );
  if (filter.type) where.push(sql`s.type = ${filter.type}`);
  if (filter.status) where.push(sql`s.status = ${filter.status}`);
  if (filter.certification) where.push(sql`${filter.certification} = ANY (s.certifications)`);
  if (filter.minRating) where.push(sql`s.rating >= ${filter.minRating}`);
  const match = filter.ingredient ? ingredientCondition(filter.ingredient) : sql`FALSE`;
  if (filter.ingredient)
    where.push(
      sql`EXISTS (SELECT 1 FROM supplier_ingredients i WHERE i.supplier_id = s.id AND ${fragment(match)})`,
    );

  const rows = await db.query(sql`
    SELECT s.*,
      (SELECT count(*)::int FROM supplier_ingredients i WHERE i.supplier_id = s.id) AS ingredient_count,
      ARRAY(SELECT i.ingredient_name FROM supplier_ingredients i WHERE i.supplier_id = s.id
            ORDER BY i.ingredient_name LIMIT 6) AS preview,
      (SELECT coalesce(json_agg(i ORDER BY i.price NULLS LAST, i.ingredient_name), '[]'::json)
         FROM supplier_ingredients i WHERE i.supplier_id = s.id AND ${fragment(match)}) AS matches
    FROM suppliers s
    WHERE ${fragment(joinSql(where, " AND "))}
    ORDER BY s.status = 'active' DESC, s.rating DESC NULLS LAST, lower(s.name)
    LIMIT ${filter.limit ?? 1000}`);
  return rows.map((row) => ({
    ...toSupplier(row),
    ingredientCount: Number(row.ingredient_count ?? 0),
    preview: (row.preview as string[] | null) ?? [],
    matches: ((row.matches as Row[] | null) ?? []).map(toIngredient),
  }));
}

export async function countSuppliers(db: Db): Promise<number> {
  const [row] = await db.query(sql`SELECT count(*)::int AS n FROM suppliers`);
  return Number(row?.n ?? 0);
}

export async function getSupplier(
  db: Db,
  id: string,
): Promise<(Supplier & { ingredients: SupplierIngredient[] }) | undefined> {
  if (!/^\d+$/.test(id)) return undefined;
  const [row] = await db.query(sql`SELECT * FROM suppliers WHERE id = ${id}`);
  if (!row) return undefined;
  const ingredients = await db.query(
    sql`SELECT * FROM supplier_ingredients WHERE supplier_id = ${id} ORDER BY lower(ingredient_name), grade`,
  );
  return { ...toSupplier(row), ingredients: ingredients.map(toIngredient) };
}

/** Free-text ingredient names already in use (catalogue names are offered separately). */
export async function freeTextIngredientNames(db: Db): Promise<string[]> {
  const rows = await db.query(sql`
    SELECT min(ingredient_name) AS name FROM supplier_ingredients
    WHERE product_slug IS NULL GROUP BY ingredient_key ORDER BY 1 LIMIT 2000`);
  return rows.map((r) => str(r.name));
}

export interface SupplierFacets {
  /** Offered ingredients: key, a name for it, and how many suppliers offer it. */
  ingredients: { key: string; slug?: string; name: string; count: number }[];
  locations: { label: string; count: number }[];
  types: Record<string, number>;
  statuses: Record<string, number>;
  certifications: Record<string, number>;
  /** Suppliers rated exactly 1–5. */
  ratings: Record<string, number>;
}

/** Values in use and how many suppliers have each, for the filter menus. */
export async function supplierFacets(db: Db): Promise<SupplierFacets> {
  const [ingredients, locations, groups] = await Promise.all([
    db.query(sql`
      SELECT ingredient_key AS key, min(product_slug) AS slug, min(ingredient_name) AS name,
        count(DISTINCT supplier_id)::int AS n
      FROM supplier_ingredients GROUP BY ingredient_key ORDER BY n DESC, name LIMIT 3000`),
    db.query(sql`
      SELECT min(v) AS label, count(DISTINCT id)::int AS n FROM (
        SELECT id, trim(city) AS v FROM suppliers UNION ALL
        SELECT id, trim(state) FROM suppliers UNION ALL
        SELECT id, trim(country) FROM suppliers
      ) t WHERE v <> '' GROUP BY lower(v) ORDER BY n DESC, label LIMIT 2000`),
    db.query(sql`
      SELECT 'type' AS k, type AS v, count(*)::int AS n FROM suppliers GROUP BY type
      UNION ALL SELECT 'status', status, count(*)::int FROM suppliers GROUP BY status
      UNION ALL SELECT 'rating', rating::text, count(*)::int FROM suppliers
        WHERE rating IS NOT NULL GROUP BY rating
      UNION ALL SELECT 'cert', c, count(*)::int FROM suppliers, unnest(certifications) AS c
        GROUP BY c`),
  ]);
  const facets: SupplierFacets = {
    ingredients: ingredients.map((r) => ({
      key: str(r.key),
      slug: r.slug ? str(r.slug) : undefined,
      name: str(r.name),
      count: Number(r.n),
    })),
    locations: locations.map((r) => ({ label: str(r.label), count: Number(r.n) })),
    types: {},
    statuses: {},
    certifications: {},
    ratings: {},
  };
  const bucket: Record<string, Record<string, number>> = {
    type: facets.types,
    status: facets.statuses,
    rating: facets.ratings,
    cert: facets.certifications,
  };
  for (const r of groups) bucket[str(r.k)]![str(r.v)] = Number(r.n);
  return facets;
}

/** Certifications in use beyond the standard list, for the filter. */
export async function certificationsInUse(db: Db): Promise<string[]> {
  const rows = await db.query(
    sql`SELECT DISTINCT unnest(certifications) AS c FROM suppliers ORDER BY 1`,
  );
  return rows.map((r) => str(r.c));
}

const columns = (input: SupplierInput) => ({
  name: input.name,
  type: input.type,
  status: input.status,
  contact_name: input.contactName,
  email: input.email.toLowerCase(),
  extra_emails: input.extraEmails,
  phone: input.phone,
  website: input.website,
  gstin: input.gstin.toUpperCase(),
  address: input.address,
  city: input.city,
  state: input.state,
  country: input.country || "India",
  certifications: input.certifications,
  rating: input.rating ?? null,
  payment_terms: input.paymentTerms,
  notes: input.notes,
});

export function insertSupplierQuery(input: SupplierInput, actor: string): Query {
  const c = columns(input);
  return sql`
    INSERT INTO suppliers (name, type, status, contact_name, email, extra_emails, phone, website, gstin,
      address, city, state, country, certifications, rating, payment_terms, notes, created_by, updated_by)
    VALUES (${c.name}, ${c.type}, ${c.status}, ${c.contact_name}, ${c.email}, ${c.extra_emails}, ${c.phone},
      ${c.website}, ${c.gstin}, ${c.address}, ${c.city}, ${c.state}, ${c.country}, ${c.certifications}::text[],
      ${c.rating}, ${c.payment_terms}, ${c.notes}, ${actor}, ${actor})
    RETURNING id`;
}

export async function createSupplier(db: Db, input: SupplierInput, actor: string): Promise<string> {
  const [row] = await db.query(insertSupplierQuery(input, actor));
  await syncContactsFromCompanies(db, "supplier", [String(row!.id)]);
  return String(row!.id);
}

export async function updateSupplier(db: Db, id: string, input: SupplierInput, actor: string) {
  const c = columns(input);
  const rows = await db.query(sql`
    UPDATE suppliers SET name = ${c.name}, type = ${c.type}, status = ${c.status},
      contact_name = ${c.contact_name}, email = ${c.email}, extra_emails = ${c.extra_emails},
      phone = ${c.phone}, website = ${c.website}, gstin = ${c.gstin}, address = ${c.address},
      city = ${c.city}, state = ${c.state}, country = ${c.country},
      certifications = ${c.certifications}::text[], rating = ${c.rating},
      payment_terms = ${c.payment_terms}, notes = ${c.notes}, updated_by = ${actor}, updated_at = now()
    WHERE id = ${id} RETURNING id`);
  if (rows.length) await syncContactsFromCompanies(db, "supplier", [id]);
  return rows.length > 0;
}

export async function deleteSupplier(db: Db, id: string) {
  const rows = await db.query(sql`DELETE FROM suppliers WHERE id = ${id} RETURNING id`);
  return rows.length > 0;
}

export class DuplicateIngredientError extends Error {
  constructor() {
    super("This supplier already lists that ingredient in that grade.");
  }
}

const touch = (supplierId: string, actor: string) =>
  sql`UPDATE suppliers SET updated_at = now(), updated_by = ${actor} WHERE id = ${supplierId}`;

/** Adds an ingredient offer, or updates the terms if the supplier already lists it in that grade. */
export async function addSupplierIngredient(
  db: Db,
  supplierId: string,
  ingredient: ResolvedIngredient,
  terms: IngredientTerms,
  actor: string,
) {
  await db.batch([
    sql`
      INSERT INTO supplier_ingredients (supplier_id, ingredient_key, product_slug, ingredient_name, grade,
        price, currency, price_unit, moq_kg, lead_time_days, notes)
      VALUES (${supplierId}, ${ingredient.key}, ${ingredient.slug ?? null}, ${ingredient.name}, ${terms.grade},
        ${terms.price ?? null}, ${terms.currency}, ${terms.priceUnit}, ${terms.moqKg ?? null},
        ${terms.leadTimeDays ?? null}, ${terms.notes})
      ON CONFLICT (supplier_id, ingredient_key, grade) DO UPDATE SET
        ingredient_name = EXCLUDED.ingredient_name, product_slug = EXCLUDED.product_slug,
        price = EXCLUDED.price, currency = EXCLUDED.currency, price_unit = EXCLUDED.price_unit,
        moq_kg = EXCLUDED.moq_kg, lead_time_days = EXCLUDED.lead_time_days, notes = EXCLUDED.notes,
        updated_at = now()`,
    touch(supplierId, actor),
  ]);
}

export interface SimilarIngredient {
  id: string;
  name: string;
  grade: string;
  /** Same ingredient and grade: adding again would update it. */
  same: boolean;
}

const ingredientKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "");

/**
 * Ingredients this supplier already lists that are the same as, or nearly the same as, one being
 * added (same catalogue entry, or names equal or one inside the other ignoring spaces and marks).
 */
export async function similarSupplierIngredients(
  db: Db,
  supplierId: string,
  ingredient: ResolvedIngredient,
  grade: string,
): Promise<SimilarIngredient[]> {
  const rows = await db.query(sql`
    SELECT id, ingredient_key, ingredient_name, grade FROM supplier_ingredients
    WHERE supplier_id = ${supplierId} ORDER BY ingredient_name, grade`);
  const key = ingredientKey(ingredient.name);
  return rows
    .filter((r) => {
      if (String(r.ingredient_key) === ingredient.key) return true;
      const other = ingredientKey(String(r.ingredient_name));
      if (!key || !other) return false;
      return (
        other === key ||
        (Math.min(other.length, key.length) >= 5 && (other.includes(key) || key.includes(other)))
      );
    })
    .map((r) => ({
      id: String(r.id),
      name: String(r.ingredient_name),
      grade: String(r.grade ?? ""),
      same:
        String(r.ingredient_key) === ingredient.key &&
        String(r.grade ?? "")
          .trim()
          .toLowerCase() === grade.trim().toLowerCase(),
    }))
    .slice(0, 8);
}

export async function updateSupplierIngredient(
  db: Db,
  supplierId: string,
  ingredientId: string,
  terms: IngredientTerms,
  actor: string,
) {
  try {
    const [rows] = await db.batch([
      sql`
        UPDATE supplier_ingredients SET grade = ${terms.grade}, price = ${terms.price ?? null},
          currency = ${terms.currency}, price_unit = ${terms.priceUnit}, moq_kg = ${terms.moqKg ?? null},
          lead_time_days = ${terms.leadTimeDays ?? null}, notes = ${terms.notes}, updated_at = now()
        WHERE id = ${ingredientId} AND supplier_id = ${supplierId} RETURNING id`,
      touch(supplierId, actor),
    ]);
    return (rows?.length ?? 0) > 0;
  } catch (error) {
    if (/duplicate key|unique/i.test(String(error))) throw new DuplicateIngredientError();
    throw error;
  }
}

export async function removeSupplierIngredient(
  db: Db,
  supplierId: string,
  ingredientId: string,
  actor: string,
) {
  await db.batch([
    sql`DELETE FROM supplier_ingredients WHERE id = ${ingredientId} AND supplier_id = ${supplierId}`,
    touch(supplierId, actor),
  ]);
}

/* ---------- Form parsing (shared by the server actions; plain FormData so it can be tested) ---------- */

const field = (data: FormData, name: string, max = 500) => clean(data.get(name)).slice(0, max);

export function parseSupplierForm(
  data: FormData,
): { input: SupplierInput; error?: undefined } | { error: string; input?: undefined } {
  const name = field(data, "name", 200);
  if (!name) return { error: "Enter the supplier's name." };
  const type = supplierTypes.find((t) => t.id === field(data, "type"))?.id ?? "manufacturer";
  const status = supplierStatuses.find((s) => s.id === field(data, "status"))?.id ?? "active";
  const email = field(data, "email", 200).toLowerCase();
  if (email && !EMAIL_PATTERN.test(email))
    return { error: "The email address does not look right." };
  const extra = splitEmails(String(data.get("extraEmails") ?? ""));
  const badExtra = extra.find((e) => !EMAIL_PATTERN.test(e));
  if (badExtra)
    return { error: `"${badExtra}" in the extra emails does not look like an email address.` };
  const gstin = field(data, "gstin", 20).toUpperCase().replace(/\s/g, "");
  if (gstin && !GSTIN_PATTERN.test(gstin))
    return { error: "The GSTIN should be 15 characters, for example 27ABCDE1234F1Z5." };
  let website = field(data, "website", 300);
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
  const ratingText = field(data, "rating");
  const rating = ratingText ? Number(ratingText) : undefined;
  if (rating !== undefined && !(Number.isInteger(rating) && rating >= 1 && rating <= 5))
    return { error: "Choose a rating from 1 to 5." };
  const certifications = [
    ...data.getAll("certifications").map((c) => clean(c)),
    ...String(data.get("otherCertifications") ?? "")
      .split(/[,;\n]+/)
      .map((c) => clean(c)),
  ].filter(Boolean);

  return {
    input: {
      name,
      type,
      status,
      contactName: field(data, "contactName", 200),
      email,
      extraEmails: extra.join(", "),
      phone: field(data, "phone", 100),
      website,
      gstin,
      address: field(data, "address", 500),
      city: field(data, "city", 100),
      state: field(data, "state", 100),
      country: field(data, "country", 100) || "India",
      certifications: [...new Set(certifications)].slice(0, 40),
      rating,
      paymentTerms: field(data, "paymentTerms", 300),
      notes: String(data.get("notes") ?? "")
        .trim()
        .slice(0, 5000),
    },
  };
}

export function parseTermsForm(
  data: FormData,
): { terms: IngredientTerms; error?: undefined } | { error: string; terms?: undefined } {
  const optionalNumber = (name: string, label: string, integer = false) => {
    const text = field(data, name).replace(/,/g, "");
    if (!text) return { value: undefined };
    const value = Number(text);
    if (!Number.isFinite(value) || value < 0 || (integer && !Number.isInteger(value)))
      return { error: `${label} should be a number.` };
    return { value };
  };
  const price = optionalNumber("price", "Price");
  const moq = optionalNumber("moqKg", "Minimum order");
  const lead = optionalNumber("leadTimeDays", "Lead time", true);
  const error = price.error ?? moq.error ?? lead.error;
  if (error) return { error };
  return {
    terms: {
      grade: field(data, "grade", 120),
      price: price.value,
      currency: currencies.find((c) => c === field(data, "currency")) ?? "INR",
      priceUnit: priceUnits.find((u) => u.id === field(data, "priceUnit"))?.id ?? "kg",
      moqKg: moq.value,
      leadTimeDays: lead.value,
      notes: field(data, "notes", 1000),
    },
  };
}

/** Everyone a request for quotation goes to for this supplier: main email first, then extras. */
export const supplierEmails = (supplier: Pick<Supplier, "email" | "extraEmails">) => [
  ...new Set([supplier.email, ...splitEmails(supplier.extraEmails)].filter(Boolean)),
];

/** Suppliers matching a filter, each with all its ingredient offers (for the CSV export). */
export async function listSuppliersWithIngredients(db: Db, filter: SupplierFilter = {}) {
  const suppliers = await listSuppliers(db, { ...filter, limit: filter.limit ?? 5000 });
  if (suppliers.length === 0) return [];
  const rows = await db.query(sql`
    SELECT * FROM supplier_ingredients WHERE supplier_id = ANY (${suppliers.map((s) => s.id)}::bigint[])
    ORDER BY lower(ingredient_name), grade`);
  const byId = new Map<string, SupplierIngredient[]>();
  for (const row of rows) {
    const list = byId.get(String(row.supplier_id)) ?? [];
    list.push(toIngredient(row));
    byId.set(String(row.supplier_id), list);
  }
  return suppliers.map((s) => ({ ...s, ingredients: byId.get(s.id) ?? [] }));
}
