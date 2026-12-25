"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { EMAIL_PATTERN, GSTIN_PATTERN } from "@/lib/admin/supplier-values";
import {
  createCustomer,
  deleteCustomer,
  findCustomer,
  getCustomer,
  isCustomerType,
  updateCustomerRecord,
  type CustomerInput,
} from "@/lib/crm/customers";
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
