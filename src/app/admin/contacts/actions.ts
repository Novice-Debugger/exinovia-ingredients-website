"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { EMAIL_PATTERN } from "@/lib/admin/supplier-values";
import {
  addContact,
  ContactError,
  getContact,
  mergeCustomers,
  mergeSuppliers,
  removeContact,
  setPrimaryContact,
  updateContact,
  type ContactInput,
  type OwnerKind,
} from "@/lib/crm/contacts";
import { formText } from "@/lib/crm/form-values";

/*
 * Contacts (POCs) of suppliers and customers, and merging two records of the same company. Every
 * action checks who is signed in.
 */

const fail = (message: string): FormState => ({ ok: false, message });
const validId = (id: string) => /^\d{1,18}$/.test(id);

function contactInput(data: FormData): ContactInput | string {
  const input: ContactInput = {
    name: formText(data, "name", 200),
    designation: formText(data, "designation", 120),
    email: formText(data, "email", 200).toLowerCase(),
    phone: formText(data, "phone", 60),
    copyOnRfq: data.get("copyOnRfq") === "yes",
  };
  if (!input.name && !input.email && !input.phone) return "Enter a name, email or phone.";
  if (input.email && !EMAIL_PATTERN.test(input.email)) return "Check the email address.";
  return input;
}

const ownerKind = (value: string): OwnerKind | undefined =>
  value === "supplier" || value === "customer" ? value : undefined;

export async function addContactAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const kind = ownerKind(formText(data, "kind", 20));
  const id = formText(data, "ownerId", 20);
  if (!kind || !validId(id)) return fail("This record is no longer here. Reload the page.");
  const input = contactInput(data);
  if (typeof input === "string") return fail(input);
  const db = await getDb();
  const [owner] = await db.query(
    kind === "supplier"
      ? { text: "SELECT id FROM suppliers WHERE id = $1", params: [id] }
      : { text: "SELECT id FROM customers WHERE id = $1", params: [id] },
  );
  if (!owner) return fail("This record is no longer here. Reload the page.");
  await addContact(db, { kind, id }, input, user.name);
  // Their emails not yet linked to anyone now show on this company's page.
  if (input.email)
    await db.query(
      kind === "supplier"
        ? {
            text: "UPDATE emails SET supplier_id = $1 WHERE lower(from_email) = $2 AND supplier_id IS NULL AND customer_id IS NULL",
            params: [id, input.email],
          }
        : {
            text: "UPDATE emails SET customer_id = $1 WHERE lower(from_email) = $2 AND supplier_id IS NULL AND customer_id IS NULL",
            params: [id, input.email],
          },
    );
  refresh();
  return { ok: true, message: `${input.name || input.email || "Contact"} added.` };
}

export async function updateContactAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const id = formText(data, "contactId", 20);
  const input = contactInput(data);
  if (typeof input === "string") return fail(input);
  try {
    if (!validId(id) || !(await updateContact(await getDb(), id, input)))
      return fail("This contact is no longer here. Reload the page.");
  } catch (error) {
    if (error instanceof ContactError) return fail(error.message);
    throw error;
  }
  refresh();
  return { ok: true, message: "Contact saved." };
}

export async function setPrimaryContactAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const id = formText(data, "contactId", 20);
  if (!validId(id) || !(await setPrimaryContact(await getDb(), id)))
    return fail("This contact is no longer here. Reload the page.");
  refresh();
  return { ok: true, message: "Main contact changed." };
}

export async function removeContactAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const id = formText(data, "contactId", 20);
  const db = await getDb();
  const contact = validId(id) ? await getContact(db, id) : undefined;
  if (!contact) return fail("This contact is no longer here. Reload the page.");
  await removeContact(db, id);
  refresh();
  return { ok: true, message: `${contact.name || contact.email || "Contact"} removed.` };
}

/** Possible duplicates: merge the second record into the first (never automatic). */
export async function mergeAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const kind = ownerKind(formText(data, "kind", 20));
  const keep = formText(data, "keep", 20);
  const drop = formText(data, "drop", 20);
  if (!kind || !validId(keep) || !validId(drop)) return fail("Choose the two records to merge.");
  try {
    if (kind === "supplier") await mergeSuppliers(await getDb(), keep, drop, user.name);
    else await mergeCustomers(await getDb(), keep, drop, user.name);
  } catch (error) {
    if (error instanceof ContactError) return fail(error.message);
    throw error;
  }
  if (data.get("go") === "yes")
    redirect(`/admin/${kind === "supplier" ? "suppliers" : "customers"}/${keep}?merged=1`);
  refresh();
  return { ok: true, message: "Merged." };
}
