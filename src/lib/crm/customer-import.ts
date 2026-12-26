import { sql, type Db } from "@/lib/admin/db";
import { EMAIL_PATTERN, GSTIN_PATTERN } from "@/lib/admin/supplier-values";
import { csvCell } from "@/lib/enquiry/present";
import {
  createCustomer,
  customerTypeLabel,
  findCustomer,
  getCustomer,
  type CustomerInput,
  type CustomerSummary,
  type CustomerType,
} from "./customers";

import { addContact, emailDomain, knownDomains, syncContactsFromCompanies } from "./contacts";

export { ImportFileError, readSpreadsheet } from "@/lib/admin/supplier-import";

/**
 * Customers (buyers and referral partners) to and from a spreadsheet. The export uses the columns
 * the import understands, so it can be edited in Excel and imported back. Importing never
 * deletes: a customer already here (same email, phone or company) gets the sheet's filled-in
 * values, and blank cells leave what is saved.
 */

export const CUSTOMER_CSV_HEADER = [
  "Type",
  "Contact name",
  "Company",
  "Email",
  "Phone",
  "City",
  "GSTIN",
  "Notes",
];

/** Shown in the export only; the import leaves them alone. */
const SUMMARY_HEADER = [
  "Enquiries",
  "Open",
  "Won",
  "Order value (INR)",
  "Last enquiry",
  "Added on",
];

type Field = "type" | "name" | "organisation" | "email" | "phone" | "city" | "gstin" | "notes";

const FIELD_NAMES: Record<Field, string[]> = {
  type: ["type", "customer type", "category", "kind"],
  name: ["contact name", "contact person", "contact", "name", "person", "poc", "buyer name"],
  organisation: [
    "company",
    "company name",
    "organisation",
    "organization",
    "firm",
    "business",
    "customer",
    "customer name",
  ],
  email: ["email", "e-mail", "email id", "e-mail id", "email address", "mail"],
  phone: ["phone", "phone number", "mobile", "mobile number", "contact number", "whatsapp", "tel"],
  city: ["city", "location", "town", "deliver to", "place"],
  gstin: ["gstin", "gst", "gst no", "gst no.", "gst number", "gstin number"],
  notes: ["notes", "note", "remarks", "comments"],
};

export const CUSTOMER_FIELD_LABELS: Record<Field, string> = {
  type: "Type",
  name: "Contact name",
  organisation: "Company",
  email: "Email",
  phone: "Phone",
  city: "City",
  gstin: "GSTIN",
  notes: "Notes",
};

const key = (value: unknown) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
const lookup = new Map<string, Field>();
for (const [field, names] of Object.entries(FIELD_NAMES) as [Field, string[]][])
  for (const name of names) lookup.set(key(name), field);

export const customerFieldForHeader = (header: unknown): Field | undefined =>
  lookup.get(key(header));

const clean = (value: unknown) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();

function typeOf(value: string): CustomerType | undefined {
  const k = key(value);
  if (!k || ["buyer", "customer", "client", "buyers", "customers"].includes(k)) return "buyer";
  if (k.includes("referr") || k.includes("partner") || k === "reference") return "referral_partner";
  return undefined;
}

const toCsv = (rows: unknown[][]) =>
  "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";

const isoDate = (date?: Date) => (date ? date.toISOString().slice(0, 10) : "");

export function customersToCsv(customers: CustomerSummary[]): string {
  return toCsv([
    [...CUSTOMER_CSV_HEADER, ...SUMMARY_HEADER],
    ...customers.map((c) => [
      customerTypeLabel(c.type),
      c.name,
      c.organisation,
      c.email,
      c.phone,
      c.city,
      c.gstin,
      c.notes,
      c.enquiries,
      c.open,
      c.won,
      c.orderValue || "",
      isoDate(c.lastEnquiryAt),
      isoDate(c.createdAt),
    ]),
  ]);
}

export function customerTemplateCsv(): string {
  return toCsv([
    CUSTOMER_CSV_HEADER,
    [
      "Buyer",
      "Purchase Team",
      "Example Cosmetics Pvt Ltd",
      "purchase@example.com",
      "+91 98765 43210",
      "Surat",
      "",
      "",
    ],
    [
      "Referral partner",
      "",
      "Example Traders",
      "info@example.org",
      "",
      "Vadodara",
      "",
      "Passes on enquiries",
    ],
  ]);
}

export interface ParsedCustomers {
  kind: "customers";
  sheet: string;
  dataRows: number;
  columns: { header: string; field: Field }[];
  ignoredColumns: string[];
  customers: CustomerInput[];
  problems: string[];
}

/** Turns spreadsheet rows into customers, merging repeats of the same email. */
export function parseCustomerRows(
  sheets: { name: string; rows: (string | null)[][] }[],
): ParsedCustomers {
  let sheetName = "";
  let headerIndex = -1;
  let fields: (Field | undefined)[] = [];
  let rows: (string | null)[][] = [];
  for (const sheet of sheets) {
    for (let r = 0; r < Math.min(sheet.rows.length, 15); r++) {
      const found = (sheet.rows[r] ?? []).map(customerFieldForHeader);
      const known = found.filter(Boolean);
      if (
        known.length >= 2 &&
        (found.includes("name") || found.includes("organisation") || found.includes("email"))
      ) {
        sheetName = sheet.name;
        headerIndex = r;
        fields = found;
        rows = sheet.rows;
        break;
      }
    }
    if (headerIndex >= 0) break;
  }
  if (headerIndex < 0)
    return {
      kind: "customers",
      sheet: sheets[0]?.name ?? "",
      dataRows: 0,
      columns: [],
      ignoredColumns: [],
      customers: [],
      problems: [
        "No header row was found. The first row needs column names such as Company, Contact name and Email.",
      ],
    };

  const header = rows[headerIndex] ?? [];
  const columns: ParsedCustomers["columns"] = [];
  const ignoredColumns: string[] = [];
  const used = new Set<Field>();
  header.forEach((h, i) => {
    const field = fields[i];
    const label = clean(h);
    if (field && !used.has(field)) {
      used.add(field);
      columns.push({ header: label, field });
    } else {
      if (label) ignoredColumns.push(label);
      fields[i] = undefined;
    }
  });

  const problems: string[] = [];
  const customers: CustomerInput[] = [];
  const byEmail = new Map<string, CustomerInput>();
  let dataRows = 0;
  for (let r = headerIndex + 1; r < rows.length; r++) {
    const row = rows[r] ?? [];
    const values: Partial<Record<Field, string>> = {};
    fields.forEach((field, i) => {
      if (field) values[field] = clean(row[i]);
    });
    if (!Object.values(values).some(Boolean)) continue;
    dataRows++;
    const line = `Row ${r + 1}`;
    const type = typeOf(values.type ?? "");
    if (!type)
      problems.push(
        `${line}: type “${values.type}” is not Buyer or Referral partner; saved as Buyer.`,
      );
    let email = (values.email ?? "").toLowerCase();
    if (email && !EMAIL_PATTERN.test(email)) {
      problems.push(`${line}: “${values.email}” is not an email address; left out.`);
      email = "";
    }
    let gstin = (values.gstin ?? "").toUpperCase().replace(/\s+/g, "");
    if (gstin && !GSTIN_PATTERN.test(gstin)) {
      problems.push(`${line}: GSTIN “${values.gstin}” does not look right; left out.`);
      gstin = "";
    }
    const input: CustomerInput = {
      type: type ?? "buyer",
      name: (values.name ?? "").slice(0, 200),
      organisation: (values.organisation ?? "").slice(0, 200),
      email: email.slice(0, 200),
      phone: (values.phone ?? "").slice(0, 40),
      city: (values.city ?? "").slice(0, 100),
      gstin,
      notes: (values.notes ?? "").slice(0, 2000),
    };
    if (!input.name && !input.organisation && !input.email && !input.phone) {
      problems.push(`${line}: no name, company, email or phone; skipped.`);
      continue;
    }
    const k = input.email ? `${input.type}:${input.email}` : "";
    const earlier = k ? byEmail.get(k) : undefined;
    if (earlier) {
      for (const f of ["name", "organisation", "phone", "city", "gstin", "notes"] as const)
        if (input[f]) earlier[f] = input[f];
      continue;
    }
    customers.push(input);
    if (k) byEmail.set(k, input);
  }
  return {
    kind: "customers",
    sheet: sheetName,
    dataRows,
    columns,
    ignoredColumns,
    customers: customers.slice(0, 5000),
    problems,
  };
}

export interface CustomerImportPlan {
  newCustomers: number;
  updatedCustomers: number;
  /** For each customer in the file: the id of the one already here, if any. */
  matches: (string | undefined)[];
  /**
   * For new people whose email domain belongs to a customer already here: that customer, to ask
   * whether they should be added as its contact instead of as a new customer.
   */
  sameCompany: ({ id: string; name: string; domain: string } | undefined)[];
}

export async function planCustomerImport(
  db: Db,
  parsed: ParsedCustomers,
): Promise<CustomerImportPlan> {
  const matches: (string | undefined)[] = [];
  for (const c of parsed.customers) matches.push((await findCustomer(db, c.type, c))?.id);
  const domains = await knownDomains(db, "customer");
  const sameCompany = parsed.customers.map((c, i) => {
    const domain = matches[i] ? undefined : emailDomain(c.email);
    const found = domain ? domains.get(`${c.type}:${domain}`) : undefined;
    return found && domain ? { ...found, domain } : undefined;
  });
  const updated = matches.filter(Boolean).length;
  return {
    newCustomers: matches.length - updated,
    updatedCustomers: updated,
    matches,
    sameCompany,
  };
}

/**
 * Saves the customers: new ones added, existing ones given the sheet's filled-in values. People
 * ticked to join a customer already here (`joinTo`: row index → customer id) become its contacts.
 */
export async function applyCustomerImport(
  db: Db,
  parsed: ParsedCustomers,
  actor: string,
  joinTo: Record<number, string> = {},
) {
  let added = 0;
  let updated = 0;
  let skipped = 0;
  let contacts = 0;
  for (const [index, c] of parsed.customers.entries()) {
    const existing = await findCustomer(db, c.type, c);
    try {
      const join = !existing && joinTo[index] ? await getCustomer(db, joinTo[index]) : undefined;
      if (join) {
        await addContact(
          db,
          { kind: "customer", id: join.id },
          { name: c.name, designation: "", email: c.email, phone: c.phone },
          actor,
        );
        contacts++;
      } else if (existing) {
        await db.query(sql`
          UPDATE customers SET
            name = CASE WHEN ${c.name} = '' THEN name ELSE ${c.name} END,
            organisation = CASE WHEN ${c.organisation} = '' THEN organisation ELSE ${c.organisation} END,
            email = CASE WHEN ${c.email} = '' THEN email ELSE ${c.email} END,
            phone = CASE WHEN ${c.phone} = '' THEN phone ELSE ${c.phone} END,
            city = CASE WHEN ${c.city} = '' THEN city ELSE ${c.city} END,
            gstin = CASE WHEN ${c.gstin} = '' THEN gstin ELSE ${c.gstin} END,
            notes = CASE WHEN ${c.notes} = '' THEN notes ELSE ${c.notes} END,
            updated_at = now()
          WHERE id = ${existing.id}`);
        await syncContactsFromCompanies(db, "customer", [existing.id]);
        updated++;
      } else {
        await createCustomer(db, c, actor);
        added++;
      }
    } catch (error) {
      // Another customer of this type already has the email (changed in the sheet): left as is.
      console.warn("[customers] import row skipped", error);
      skipped++;
    }
  }
  return { added, updated, skipped, contacts };
}

/* ---------- Checked files waiting for "Import now" (shared with the supplier import) ---------- */

export async function savePendingCustomers(
  db: Db,
  id: string,
  parsed: ParsedCustomers,
  actor: string,
) {
  await db.batch([
    sql`DELETE FROM supplier_imports WHERE created_at < now() - interval '1 day'`,
    sql`INSERT INTO supplier_imports (id, data, created_by) VALUES (${id}, ${JSON.stringify(parsed)}::jsonb, ${actor})`,
  ]);
}

/** Claims a checked file once (a second click or another tab gets nothing). */
export async function claimPendingCustomers(
  db: Db,
  id: string,
): Promise<ParsedCustomers | undefined> {
  const [row] = await db.query(sql`
    UPDATE supplier_imports SET applied_at = now()
    WHERE id = ${id} AND applied_at IS NULL AND created_at > now() - interval '1 day'
      AND data->>'kind' = 'customers'
    RETURNING data`);
  if (!row) return undefined;
  return (typeof row.data === "string" ? JSON.parse(row.data) : row.data) as ParsedCustomers;
}

export async function releasePendingCustomers(db: Db, id: string) {
  await db.query(sql`UPDATE supplier_imports SET applied_at = NULL WHERE id = ${id}`);
}
