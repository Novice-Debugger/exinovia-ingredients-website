import { readXlsx } from "../../../scripts/lib/xlsx.mjs";
import { fragment, joinSql, sql, type Db, type Query } from "./db";
import { normaliseName, type IngredientMatcher } from "./ingredient-match";
import {
  clean,
  currencies,
  EMAIL_PATTERN,
  GSTIN_PATTERN,
  normaliseCertification,
  parseAmount,
  parseLeadDays,
  parseMoqKg,
  parseRating,
  parseSupplierType,
  priceUnits,
  splitEmails,
  splitList,
  supplierStatuses,
} from "./supplier-values";
import { insertSupplierQuery, type IngredientTerms, type SupplierInput } from "./suppliers";
import { syncContactsFromCompanies } from "@/lib/crm/contacts";

/**
 * Spreadsheet import for the supplier database. A sheet has one row per supplier and ingredient
 * (supplier details may repeat, or be left blank on the following rows); an "Ingredients" column
 * may also list several names separated by commas. Column names are matched loosely.
 *
 * Importing never deletes: matching suppliers (by email, then GSTIN, then name) get the sheet's
 * non-empty values, and ingredient offers are added or updated.
 */

type SupplierField = keyof SupplierInput;
type IngredientField =
  | "ingredient"
  | "ingredients"
  | "grade"
  | "price"
  | "currency"
  | "priceUnit"
  | "moq"
  | "leadTime"
  | "ingredientNotes";
export type ColumnField = SupplierField | IngredientField;

const HEADERS: [ColumnField, string[]][] = [
  [
    "name",
    [
      "supplier name",
      "supplier",
      "company",
      "company name",
      "manufacturer",
      "manufacturer name",
      "vendor",
      "vendor name",
      "name",
      "firm",
      "firm name",
      "party",
      "party name",
      "supplier manufacturer",
      "supplier manufacturer name",
      "business name",
    ],
  ],
  ["type", ["type", "supplier type", "business type", "nature of business"]],
  ["status", ["status", "supplier status"]],
  [
    "contactName",
    [
      "contact person",
      "contact name",
      "contact",
      "person",
      "concerned person",
      "spoc",
      "key contact",
    ],
  ],
  ["email", ["email", "e mail", "email id", "e mail id", "email address", "mail", "mail id"]],
  [
    "extraEmails",
    [
      "other emails",
      "extra emails",
      "cc",
      "cc emails",
      "alternate email",
      "alternative email",
      "additional emails",
      "email 2",
      "second email",
    ],
  ],
  [
    "phone",
    [
      "phone",
      "mobile",
      "phone number",
      "mobile number",
      "contact number",
      "contact no",
      "phone no",
      "mobile no",
      "whatsapp",
      "whatsapp number",
      "tel",
      "telephone",
    ],
  ],
  ["website", ["website", "web", "url", "site", "web site"]],
  ["gstin", ["gstin", "gst", "gst no", "gst number", "gstin no", "gstin number", "gst in"]],
  ["address", ["address", "full address", "office address", "factory address"]],
  ["city", ["city", "town", "location"]],
  ["state", ["state", "region", "province"]],
  ["country", ["country"]],
  [
    "certifications",
    [
      "certifications",
      "certification",
      "certificates",
      "certificate",
      "certs",
      "compliance",
      "accreditations",
    ],
  ],
  ["rating", ["rating", "score", "stars", "supplier rating"]],
  [
    "paymentTerms",
    ["payment terms", "payment", "terms", "credit terms", "credit period", "payment term"],
  ],
  ["notes", ["notes", "remarks", "comments", "supplier notes", "remark"]],
  [
    "ingredients",
    [
      "ingredients",
      "products",
      "product list",
      "items",
      "ingredients offered",
      "products offered",
      "materials",
      "ingredient list",
    ],
  ],
  [
    "ingredient",
    [
      "ingredient",
      "product",
      "product name",
      "ingredient name",
      "item",
      "item name",
      "material",
      "material name",
    ],
  ],
  ["grade", ["grade", "specification", "spec", "purity", "strength", "quality"]],
  [
    "price",
    [
      "price",
      "rate",
      "price per kg",
      "rate per kg",
      "price kg",
      "price inr",
      "price rs",
      "cost",
      "price inr kg",
      "rate inr kg",
      "rate rs kg",
      "price rs kg",
    ],
  ],
  ["currency", ["currency"]],
  ["priceUnit", ["price unit", "unit", "uom", "per"]],
  [
    "moq",
    [
      "moq",
      "minimum order",
      "min order",
      "minimum order quantity",
      "moq kg",
      "min order qty",
      "minimum quantity",
    ],
  ],
  [
    "leadTime",
    ["lead time", "lead time days", "delivery time", "delivery", "lead days", "dispatch time"],
  ],
  ["ingredientNotes", ["ingredient notes", "product notes", "item notes", "price notes"]],
];

const EXACT = new Map(HEADERS.flatMap(([field, names]) => names.map((n) => [n, field] as const)));
const PREFIX: [RegExp, ColumnField][] = [
  [/^(price|rate|cost)\b/, "price"],
  [/^moq\b|^min(imum)? order/, "moq"],
  [/^lead\b|^delivery time/, "leadTime"],
  [/^(e ?mail)\b/, "email"],
  [/^(phone|mobile|contact (no|number))/, "phone"],
  [/^gst/, "gstin"],
  [/^certif/, "certifications"],
  [/^(supplier|manufacturer|company|vendor) name/, "name"],
];

const headerKey = (value: unknown) => normaliseName(clean(value));

export function fieldForHeader(header: unknown): ColumnField | undefined {
  const key = headerKey(header);
  if (!key) return undefined;
  return EXACT.get(key) ?? PREFIX.find(([pattern]) => pattern.test(key))?.[1];
}

export interface ImportIngredient {
  key: string;
  slug?: string;
  name: string;
  terms: Partial<IngredientTerms>;
}

export interface ImportSupplier {
  /** First spreadsheet row the supplier appears on (1-based, as Excel shows it). */
  row: number;
  fields: Partial<SupplierInput>;
  ingredients: ImportIngredient[];
}

export interface ParsedImport {
  sheet?: string;
  columns: { header: string; field: ColumnField }[];
  ignoredColumns: string[];
  suppliers: ImportSupplier[];
  problems: string[];
  dataRows: number;
}

/** Parses CSV text (commas or semicolons, quoted cells, new lines inside quotes). */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, "");
  const firstLine = source.split(/\r?\n/, 1)[0] ?? "";
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0)
      ? ";"
      : (firstLine.match(/\t/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0)
        ? "\t"
        : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]!;
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && source[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export class ImportFileError extends Error {}

/** Reads an uploaded .xlsx or .csv file into sheets of rows. */
export function readSpreadsheet(
  fileName: string,
  bytes: Uint8Array,
): { name: string; rows: (string | null)[][] }[] {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".csv") || lower.endsWith(".txt") || lower.endsWith(".tsv"))
    return [{ name: fileName, rows: parseCsv(new TextDecoder().decode(bytes)) }];
  if (lower.endsWith(".xlsx")) {
    try {
      return Object.entries(readXlsx(bytes)).map(([name, rows]) => ({ name, rows }));
    } catch {
      throw new ImportFileError("This file could not be read as an Excel workbook (.xlsx).");
    }
  }
  if (lower.endsWith(".xls"))
    throw new ImportFileError(
      "Old Excel files (.xls) are not supported. In Excel choose File → Save As → Excel Workbook (.xlsx), or CSV.",
    );
  throw new ImportFileError("Upload an Excel workbook (.xlsx) or a CSV file.");
}

/** Finds the header row: the first of the top 15 rows with a supplier-name column and one other known column. */
function findHeader(rows: (string | null)[][]) {
  for (let r = 0; r < Math.min(rows.length, 15); r++) {
    const fields = (rows[r] ?? []).map(fieldForHeader);
    if (fields.includes("name") && fields.filter(Boolean).length >= 2) return { index: r, fields };
  }
  return undefined;
}

const splitIngredients = (value: string, plural: boolean) =>
  (plural ? value.split(/[,;\n|]+/) : value.split(/[;\n]+/)).map((v) => clean(v)).filter(Boolean);

/**
 * Turns spreadsheet rows into suppliers with their ingredients, merging rows for the same supplier
 * (same email, GSTIN or name). Values that cannot be used are reported, not guessed.
 */
export function parseSupplierRows(
  sheets: { name: string; rows: (string | null)[][] }[],
  matcher: IngredientMatcher,
): ParsedImport {
  const sheet = sheets.find((s) => findHeader(s.rows));
  if (!sheet)
    return {
      columns: [],
      ignoredColumns: [],
      suppliers: [],
      problems: [
        'No supplier name column was found. The first row should hold column names, one of them "Supplier name" (or "Company" / "Manufacturer").',
      ],
      dataRows: 0,
    };
  const header = findHeader(sheet.rows)!;
  const headerCells = sheet.rows[header.index] ?? [];
  const columns: ParsedImport["columns"] = [];
  const ignoredColumns: string[] = [];
  const used = new Set<ColumnField>();
  header.fields.forEach((field, index) => {
    const label = clean(headerCells[index]);
    if (!label) return;
    // A second email column becomes extra emails; other repeats are ignored.
    const target = field === "email" && used.has("email") ? "extraEmails" : field;
    if (!target || (used.has(target) && target !== "extraEmails")) ignoredColumns.push(label);
    else {
      used.add(target);
      columns.push({ header: label, field: target });
    }
  });
  const columnIndex = new Map<string, number[]>();
  header.fields.forEach((_, index) => {
    const label = clean(headerCells[index]);
    const column = columns.find((c) => c.header === label);
    if (column) columnIndex.set(column.field, [...(columnIndex.get(column.field) ?? []), index]);
  });

  const problems: string[] = [];
  const suppliers: ImportSupplier[] = [];
  const byKey = new Map<string, ImportSupplier>();
  let previous: ImportSupplier | undefined;
  let dataRows = 0;

  for (let r = header.index + 1; r < sheet.rows.length; r++) {
    const cells = sheet.rows[r] ?? [];
    const rowNumber = r + 1;
    const get = (field: ColumnField) =>
      (columnIndex.get(field) ?? [])
        .map((i) => clean(cells[i]))
        .filter(Boolean)
        .join(", ");
    if (cells.every((c) => !clean(c))) continue;
    dataRows++;

    const fields: Partial<SupplierInput> = {};
    const name = get("name").slice(0, 200);
    if (name) fields.name = name;
    for (const key of [
      "contactName",
      "phone",
      "address",
      "city",
      "state",
      "country",
      "paymentTerms",
      "notes",
    ] as const) {
      const value = get(key);
      if (value) fields[key] = value.slice(0, key === "notes" ? 5000 : 500);
    }
    const emails = [...splitEmails(get("email")), ...splitEmails(get("extraEmails"))];
    const goodEmails = emails.filter((e) => EMAIL_PATTERN.test(e));
    emails
      .filter((e) => !EMAIL_PATTERN.test(e))
      .forEach((e) =>
        problems.push(`Row ${rowNumber}: "${e}" is not an email address, so it was left out.`),
      );
    if (goodEmails[0]) fields.email = goodEmails[0];
    if (goodEmails.length > 1) fields.extraEmails = goodEmails.slice(1).join(", ");
    const gstin = get("gstin").toUpperCase().replace(/\s/g, "");
    if (gstin && GSTIN_PATTERN.test(gstin)) fields.gstin = gstin;
    else if (gstin)
      problems.push(`Row ${rowNumber}: GSTIN "${gstin}" does not look right, so it was left out.`);
    const website = get("website");
    if (website) fields.website = /^https?:\/\//i.test(website) ? website : `https://${website}`;
    const type = parseSupplierType(get("type"));
    if (type) fields.type = type;
    const statusText = get("status").toLowerCase();
    const status = supplierStatuses.find(
      (s) => statusText && (s.id === statusText || s.label.toLowerCase() === statusText),
    )?.id;
    if (status) fields.status = status;
    const ratingText = get("rating");
    if (ratingText) {
      const rating = parseRating(ratingText);
      if (rating) fields.rating = rating;
      else
        problems.push(
          `Row ${rowNumber}: rating "${ratingText}" should be 1 to 5, so it was left out.`,
        );
    }
    const certs = splitList(get("certifications")).map(normaliseCertification);
    if (certs.length) fields.certifications = [...new Set(certs)];

    // Terms for the ingredient(s) on this row.
    const terms: Partial<IngredientTerms> = {};
    const grade = get("grade");
    if (grade) terms.grade = grade.slice(0, 120);
    const priceText = get("price");
    if (priceText) {
      const price = parseAmount(priceText);
      if (price !== undefined) terms.price = price;
      else
        problems.push(`Row ${rowNumber}: price "${priceText}" has no number, so it was left out.`);
      if (/\$|usd/i.test(priceText)) terms.currency = "USD";
      else if (/€|eur/i.test(priceText)) terms.currency = "EUR";
      if (/\/\s*(l|ltr|litre|liter)\b|per (l|ltr|litre|liter)\b/i.test(priceText))
        terms.priceUnit = "litre";
      else if (/\/\s*g\b|per g\b|per gram/i.test(priceText)) terms.priceUnit = "g";
    }
    const currency = currencies.find((c) => c === get("currency").toUpperCase());
    if (currency) terms.currency = currency;
    const unitText = get("priceUnit").toLowerCase();
    const unit = priceUnits.find(
      (u) =>
        unitText &&
        (unitText === u.id ||
          unitText.includes(u.id) ||
          (u.id === "litre" && /^(l|ltr|liter)/.test(unitText))),
    );
    if (unit) terms.priceUnit = unit.id;
    const moqText = get("moq");
    if (moqText) {
      const moq = parseMoqKg(moqText);
      if (moq !== undefined) terms.moqKg = moq;
      else
        problems.push(
          `Row ${rowNumber}: minimum order "${moqText}" has no number, so it was left out.`,
        );
    }
    const leadText = get("leadTime");
    if (leadText) {
      const lead = parseLeadDays(leadText);
      if (lead !== undefined) terms.leadTimeDays = lead;
      else
        problems.push(
          `Row ${rowNumber}: lead time "${leadText}" has no number, so it was left out.`,
        );
    }
    const ingredientNotes = get("ingredientNotes");
    if (ingredientNotes) terms.notes = ingredientNotes.slice(0, 1000);

    const ingredientNames = [
      ...(columnIndex.get("ingredient") ?? []).flatMap((i) =>
        splitIngredients(clean(cells[i]) ? String(cells[i]) : "", false),
      ),
      ...(columnIndex.get("ingredients") ?? []).flatMap((i) =>
        splitIngredients(clean(cells[i]) ? String(cells[i]) : "", true),
      ),
    ];

    // A row without a name continues the supplier above (merged cells, or details on the first row only).
    let supplier: ImportSupplier | undefined;
    if (!name) {
      const hasSupplierDetails = Object.keys(fields).length > 0;
      if (!previous) {
        problems.push(`Row ${rowNumber}: no supplier name, so the row was skipped.`);
        continue;
      }
      if (hasSupplierDetails && ingredientNames.length === 0) {
        problems.push(`Row ${rowNumber}: no supplier name, so the row was skipped.`);
        continue;
      }
      supplier = previous;
    } else {
      const key = fields.email
        ? `e:${fields.email}`
        : fields.gstin
          ? `g:${fields.gstin}`
          : `n:${normaliseName(name)}`;
      const nameKey = `n:${normaliseName(name)}`;
      supplier = byKey.get(key) ?? byKey.get(nameKey);
      if (!supplier) {
        supplier = { row: rowNumber, fields: {}, ingredients: [] };
        suppliers.push(supplier);
      }
      byKey.set(key, supplier);
      byKey.set(nameKey, supplier);
    }
    mergeFields(supplier.fields, fields);
    for (const ingredientName of ingredientNames) {
      const resolved = matcher.resolve(ingredientName.slice(0, 200));
      if (!resolved) continue;
      const grade = terms.grade ?? "";
      const existing = supplier.ingredients.find(
        (i) => i.key === resolved.key && (i.terms.grade ?? "") === grade,
      );
      if (existing) Object.assign(existing.terms, terms);
      else supplier.ingredients.push({ ...resolved, terms: { ...terms } });
    }
    previous = supplier;
  }

  return { sheet: sheet.name, columns, ignoredColumns, suppliers, problems, dataRows };
}

function mergeFields(into: Partial<SupplierInput>, from: Partial<SupplierInput>) {
  for (const [key, value] of Object.entries(from) as [keyof SupplierInput, never][]) {
    if (key === "certifications")
      into.certifications = [...new Set([...(into.certifications ?? []), ...(value as string[])])];
    else if (key === "extraEmails" && into.extraEmails)
      into.extraEmails = [
        ...new Set([...splitEmails(into.extraEmails), ...splitEmails(value)]),
      ].join(", ");
    else if (key === "email" && into.email && into.email !== value)
      into.extraEmails = [
        ...new Set([...splitEmails(into.extraEmails ?? ""), value as string]),
      ].join(", ");
    else into[key] = value;
  }
}

/* ---------- Matching against the database, and applying ---------- */

interface ExistingSupplier {
  id: string;
  name: string;
  email: string;
  extraEmails: string;
  gstin: string;
}

export interface ImportPlan {
  /** Per parsed supplier: the existing supplier it updates, if any. */
  matches: (ExistingSupplier | undefined)[];
  newSuppliers: number;
  updatedSuppliers: number;
  ingredientOffers: number;
}

export async function planImport(db: Db, parsed: ParsedImport): Promise<ImportPlan> {
  const rows = await db.query(sql`SELECT id, name, email, extra_emails, gstin FROM suppliers`);
  const existing: ExistingSupplier[] = rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email ?? "").toLowerCase(),
    extraEmails: String(r.extra_emails ?? ""),
    gstin: String(r.gstin ?? "").toUpperCase(),
  }));
  const byEmail = new Map(existing.filter((e) => e.email).map((e) => [e.email, e]));
  const byGstin = new Map(existing.filter((e) => e.gstin).map((e) => [e.gstin, e]));
  const byName = new Map(existing.map((e) => [normaliseName(e.name), e]));
  const matches = parsed.suppliers.map(
    (s) =>
      (s.fields.email && byEmail.get(s.fields.email)) ||
      (s.fields.gstin && byGstin.get(s.fields.gstin)) ||
      (s.fields.name && byName.get(normaliseName(s.fields.name))) ||
      undefined,
  );
  return {
    matches,
    newSuppliers: matches.filter((m) => !m).length,
    updatedSuppliers: new Set(matches.filter(Boolean).map((m) => m!.id)).size,
    ingredientOffers: parsed.suppliers.reduce((n, s) => n + s.ingredients.length, 0),
  };
}

const COLUMN_NAMES: Partial<Record<keyof SupplierInput, string>> = {
  name: "name",
  type: "type",
  status: "status",
  contactName: "contact_name",
  email: "email",
  extraEmails: "extra_emails",
  phone: "phone",
  website: "website",
  gstin: "gstin",
  address: "address",
  city: "city",
  state: "state",
  country: "country",
  rating: "rating",
  paymentTerms: "payment_terms",
  notes: "notes",
};

function ingredientUpsert(ingredients: ImportIngredient[]): Query {
  const records = ingredients.map((i) => ({
    key: i.key,
    slug: i.slug ?? null,
    name: i.name,
    grade: i.terms.grade ?? "",
    price: i.terms.price ?? null,
    currency: i.terms.currency ?? "INR",
    price_unit: i.terms.priceUnit ?? "kg",
    moq_kg: i.terms.moqKg ?? null,
    lead_time_days: i.terms.leadTimeDays ?? null,
    notes: i.terms.notes ?? "",
  }));
  return sql`
    INSERT INTO supplier_ingredients (supplier_id, ingredient_key, product_slug, ingredient_name, grade,
      price, currency, price_unit, moq_kg, lead_time_days, notes)
    SELECT s.id, x.key, x.slug, x.name, x.grade, x.price, x.currency, x.price_unit, x.moq_kg, x.lead_time_days, x.notes
    FROM s CROSS JOIN jsonb_to_recordset(${JSON.stringify(records)}::jsonb) AS x(key text, slug text, name text,
      grade text, price numeric, currency text, price_unit text, moq_kg numeric, lead_time_days int, notes text)
    ON CONFLICT (supplier_id, ingredient_key, grade) DO UPDATE SET
      ingredient_name = EXCLUDED.ingredient_name,
      product_slug = EXCLUDED.product_slug,
      price = coalesce(EXCLUDED.price, supplier_ingredients.price),
      currency = CASE WHEN EXCLUDED.price IS NULL THEN supplier_ingredients.currency ELSE EXCLUDED.currency END,
      price_unit = CASE WHEN EXCLUDED.price IS NULL THEN supplier_ingredients.price_unit ELSE EXCLUDED.price_unit END,
      moq_kg = coalesce(EXCLUDED.moq_kg, supplier_ingredients.moq_kg),
      lead_time_days = coalesce(EXCLUDED.lead_time_days, supplier_ingredients.lead_time_days),
      notes = CASE WHEN EXCLUDED.notes <> '' THEN EXCLUDED.notes ELSE supplier_ingredients.notes END,
      updated_at = now()`;
}

/** Applies a parsed import in one transaction: everything is saved, or nothing is. */
export async function applyImport(db: Db, parsed: ParsedImport, actor: string) {
  const plan = await planImport(db, parsed);
  const queries: Query[] = [];
  // Suppliers that match the same existing record are applied in turn; that is fine (later rows win).
  parsed.suppliers.forEach((supplier, index) => {
    const match = plan.matches[index];
    let cte: Query;
    if (!match) {
      const f = supplier.fields;
      const input: SupplierInput = {
        name: f.name ?? "Unnamed supplier",
        type: f.type ?? "manufacturer",
        status: f.status ?? "active",
        contactName: f.contactName ?? "",
        email: f.email ?? "",
        extraEmails: f.extraEmails ?? "",
        phone: f.phone ?? "",
        website: f.website ?? "",
        gstin: f.gstin ?? "",
        address: f.address ?? "",
        city: f.city ?? "",
        state: f.state ?? "",
        country: f.country ?? "India",
        certifications: f.certifications ?? [],
        rating: f.rating,
        paymentTerms: f.paymentTerms ?? "",
        notes: f.notes ?? "",
      };
      cte = insertSupplierQuery(input, actor);
    } else {
      const fields = { ...supplier.fields };
      // Keep a replaced or additional email address as an extra one.
      const extras = new Set([
        ...splitEmails(match.extraEmails),
        ...splitEmails(fields.extraEmails ?? ""),
      ]);
      if (fields.email && match.email && fields.email !== match.email) extras.add(match.email);
      if (fields.email) extras.delete(fields.email);
      if (fields.extraEmails !== undefined || extras.size > splitEmails(match.extraEmails).length)
        fields.extraEmails = [...extras].join(", ");
      const sets: Query[] = Object.entries(fields)
        .filter(([key]) => COLUMN_NAMES[key as keyof SupplierInput])
        .map(([key, value]) => {
          const column = COLUMN_NAMES[key as keyof SupplierInput]!;
          return sql`${fragment({ text: column, params: [] })} = ${value}`;
        });
      if (fields.certifications?.length)
        sets.push(
          sql`certifications = ARRAY(SELECT DISTINCT c FROM unnest(certifications || ${fields.certifications}::text[]) AS c ORDER BY c)`,
        );
      sets.push(sql`updated_by = ${actor}`, sql`updated_at = now()`);
      cte = sql`UPDATE suppliers SET ${fragment(joinSql(sets, ", "))} WHERE id = ${match.id} RETURNING id`;
    }
    queries.push(
      supplier.ingredients.length
        ? sql`WITH s AS (${fragment(cte)}) ${fragment(ingredientUpsert(supplier.ingredients))}`
        : cte,
    );
  });
  if (queries.length) {
    await db.batch(queries);
    // The main contact and the addresses copied on price requests follow the imported values.
    await syncContactsFromCompanies(db, "supplier");
  }
  return plan;
}

/* ---------- Pending imports (checked, waiting for "Import now") ---------- */

export async function savePendingImport(db: Db, id: string, parsed: ParsedImport, actor: string) {
  await db.batch([
    sql`DELETE FROM supplier_imports WHERE created_at < now() - interval '1 day'`,
    sql`INSERT INTO supplier_imports (id, data, created_by) VALUES (${id}, ${JSON.stringify(parsed)}::jsonb, ${actor})`,
  ]);
}

/** Claims a pending import once (a second click or another tab gets nothing). */
export async function claimPendingImport(db: Db, id: string): Promise<ParsedImport | undefined> {
  const [row] = await db.query(sql`
    UPDATE supplier_imports SET applied_at = now()
    WHERE id = ${id} AND applied_at IS NULL AND created_at > now() - interval '1 day'
      AND coalesce(data->>'kind', '') NOT IN ('customers', 'catalogue')
    RETURNING data`);
  if (!row) return undefined;
  return (typeof row.data === "string" ? JSON.parse(row.data) : row.data) as ParsedImport;
}

/** Releases a claimed import again if applying it failed, so it can be retried. */
export async function releasePendingImport(db: Db, id: string) {
  await db.query(sql`UPDATE supplier_imports SET applied_at = NULL WHERE id = ${id}`);
}
