"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { EMAIL_PATTERN, GSTIN_PATTERN } from "@/lib/admin/supplier-values";
import {
  createCustomer,
  customerDisplayName,
  customerTypeLabel,
  deleteCustomer,
  findCustomer,
  getCustomer,
  isCustomerType,
  updateCustomerRecord,
  type CustomerInput,
} from "@/lib/crm/customers";
import {
  applyCustomerImport,
  claimPendingCustomers,
  ImportFileError,
  parseCustomerRows,
  planCustomerImport,
  readSpreadsheet,
  releasePendingCustomers,
  savePendingCustomers,
} from "@/lib/crm/customer-import";
import { formParagraph, formText } from "@/lib/crm/form-values";

const fail = (message: string): FormState => ({ ok: false, message });

function parse(data: FormData): { input: CustomerInput } | { error: string } {
  const type = formText(data, "type");
  const input: CustomerInput = {
    type: isCustomerType(type) ? type : "buyer",
    name: formText(data, "name", 120),
    organisation: formText(data, "organisation", 160),
    email: formText(data, "email", 160).toLowerCase(),
    phone: formText(data, "phone", 40),
    city: formText(data, "city", 120),
    gstin: formText(data, "gstin", 20).toUpperCase().replace(/\s/g, ""),
    notes: formParagraph(data, "notes", 4000),
  };
  if (!input.name && !input.organisation) return { error: "Enter a name or company." };
  if (input.email && !EMAIL_PATTERN.test(input.email)) return { error: "Check the email address." };
  if (input.gstin && !GSTIN_PATTERN.test(input.gstin))
    return { error: "The GSTIN should be 15 characters, for example 27ABCDE1234F1Z5." };
  return { input };
}

export async function saveCustomerAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parse(data);
  if ("error" in parsed) return fail(parsed.error);
  const db = await getDb();
  const id = formText(data, "id", 20);
  const clash = parsed.input.email
    ? await findCustomer(db, parsed.input.type, { email: parsed.input.email })
    : undefined;
  if (clash && clash.id !== id)
    return fail(`${clash.organisation || clash.name} already has this email.`);
  if (id) {
    if (!(await updateCustomerRecord(db, id, parsed.input)))
      return fail("This customer no longer exists.");
    refresh();
    return { ok: true, message: "Customer saved." };
  }
  const newId = await createCustomer(db, parsed.input, user.name);
  redirect(`/admin/customers/${newId}`);
}

export async function deleteCustomerAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "owner") return fail("Only an owner can delete customers.");
  const db = await getDb();
  const id = formText(data, "id", 20);
  if (!(await getCustomer(db, id))) return fail("This customer no longer exists.");
  await deleteCustomer(db, id);
  redirect("/admin/customers");
}

/* ---------- Import from a spreadsheet ---------- */

export interface CustomerImportCheck {
  ok?: boolean;
  message?: string;
  id?: string;
  fileName?: string;
  sheet?: string;
  columns?: { header: string; field: string }[];
  ignoredColumns?: string[];
  dataRows?: number;
  newCustomers?: number;
  updatedCustomers?: number;
  problems?: string[];
  sample?: { name: string; type: string; existing: boolean }[];
}

const MAX_IMPORT_BYTES = 3.5 * 1024 * 1024;

/** Reads the file and says what would change; nothing is saved until "Import now". */
export async function checkCustomerImportAction(
  _: CustomerImportCheck,
  data: FormData,
): Promise<CustomerImportCheck> {
  const user = await requireUser();
  const file = data.get("file");
  if (!(file instanceof File) || file.size === 0)
    return { ok: false, message: "Choose a spreadsheet to check." };
  if (file.size > MAX_IMPORT_BYTES)
    return { ok: false, message: "The file is larger than 3.5 MB. Split it into smaller files." };
  let parsed;
  try {
    parsed = parseCustomerRows(
      readSpreadsheet(file.name, new Uint8Array(await file.arrayBuffer())),
    );
  } catch (error) {
    if (error instanceof ImportFileError) return { ok: false, message: error.message };
    throw error;
  }
  if (parsed.customers.length === 0)
    return {
      ok: false,
      message: "No customers were found in this file.",
      problems: parsed.problems.slice(0, 200),
      columns: parsed.columns,
    };
  const db = await getDb();
  const plan = await planCustomerImport(db, parsed);
  const id = randomBytes(16).toString("hex");
  await savePendingCustomers(db, id, parsed, user.name);
  return {
    ok: true,
    id,
    fileName: file.name,
    sheet: parsed.sheet,
    columns: parsed.columns,
    ignoredColumns: parsed.ignoredColumns,
    dataRows: parsed.dataRows,
    newCustomers: plan.newCustomers,
    updatedCustomers: plan.updatedCustomers,
    problems: parsed.problems.slice(0, 200),
    sample: parsed.customers.slice(0, 12).map((c, i) => ({
      name: customerDisplayName(c),
      type: customerTypeLabel(c.type),
      existing: Boolean(plan.matches[i]),
    })),
  };
}

export async function applyCustomerImportAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = formText(data, "id", 40);
  if (!/^[0-9a-f]{32}$/.test(id)) return fail("Check the file again.");
  const db = await getDb();
  const parsed = await claimPendingCustomers(db, id);
  if (!parsed)
    return fail(
      "This check has already been imported or is more than a day old. Check the file again.",
    );
  try {
    const result = await applyCustomerImport(db, parsed, user.name);
    refresh();
    return {
      ok: true,
      message: `Imported. ${result.added} new customer${result.added === 1 ? "" : "s"}, ${result.updated} updated${
        result.skipped
          ? `, ${result.skipped} left as they were (email already used by another customer)`
          : ""
      }.`,
    };
  } catch (error) {
    await releasePendingCustomers(db, id);
    console.error("[customers] import failed", error);
    return fail("The import failed. Try again, or check the file for unusual values.");
  }
}
