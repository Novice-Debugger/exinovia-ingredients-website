"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { EMAIL_PATTERN, splitEmails } from "@/lib/admin/supplier-values";
import { isIsoDate } from "@/lib/crm/dates";
import { enquiryIdOf } from "@/lib/crm/enquiries";
import { formParagraph, formText } from "@/lib/crm/form-values";
import { sendQuotation } from "@/lib/crm/quotation-send";
import {
  deleteDraft,
  getQuotation,
  reviseQuotation,
  saveDraft,
  startQuotation,
  withdrawQuotation,
  type LineInput,
} from "@/lib/crm/quotations";

const fail = (message: string): FormState => ({ ok: false, message });

/** Starts the quotation for an enquiry (or opens its draft, or revises the sent one). */
export async function startQuotationAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const reference = formText(data, "reference", 40).toUpperCase();
  const enquiryId = await enquiryIdOf(db, reference);
  if (!enquiryId) return fail(`No enquiry ${reference || "with that code"}.`);
  const result = await startQuotation(db, enquiryId, user.name);
  if (!result) return fail("This enquiry no longer exists.");
  redirect(`/admin/quotations/${result.id}`);
}

const num = (v: unknown) => {
  if (v === null || v === undefined || v === "") return undefined;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
};

function parseLines(raw: string): LineInput[] | string {
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    return "The lines could not be read. Reload the page.";
  }
  if (!Array.isArray(list) || list.length > 60) return "Too many lines.";
  const lines: LineInput[] = [];
  for (const item of list as Record<string, unknown>[]) {
    const description = String(item.description ?? "")
      .trim()
      .slice(0, 200);
    if (!description) return "Every line needs a description.";
    const quantity = num(item.quantity);
    const price = num(item.price);
    const marginPct = num(item.marginPct);
    const gstPct = num(item.gstPct) ?? 18;
    if (Number.isNaN(quantity) || (quantity !== undefined && quantity <= 0))
      return `Check the quantity of ${description}.`;
    if (Number.isNaN(price) || (price !== undefined && price < 0))
      return `Check the price of ${description}.`;
    if (Number.isNaN(marginPct)) return `Check the margin of ${description}.`;
    if (Number.isNaN(gstPct) || gstPct < 0 || gstPct > 28)
      return `GST for ${description} must be 0 to 28%.`;
    lines.push({
      id: typeof item.id === "string" && /^\d+$/.test(item.id) ? item.id : undefined,
      kind: item.kind === "charge" ? "charge" : "product",
      description,
      details: String(item.details ?? "")
        .trim()
        .slice(0, 300),
      quantity,
      unit: String(item.unit ?? "kg").slice(0, 20) || "kg",
      price,
      marginPct,
      gstPct,
    });
  }
  return lines;
}

export async function saveDraftAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const id = formText(data, "id", 20);
  const lines = parseLines(String(data.get("lines") ?? "[]"));
  if (typeof lines === "string") return fail(lines);
  const validUntil = formText(data, "validUntil", 10);
  if (validUntil && !isIsoDate(validUntil)) return fail("Choose the valid-until date.");
  const email = formText(data, "customerEmail", 160).toLowerCase();
  if (email && !EMAIL_PATTERN.test(email)) return fail("Check the customer's email address.");
  const result = await saveDraft(await getDb(), id, {
    customer: {
      name: formText(data, "customerName", 120),
      organisation: formText(data, "customerOrganisation", 160),
      email,
      phone: formText(data, "customerPhone", 40),
      deliverTo: formText(data, "customerDeliverTo", 200),
    },
    validUntil: validUntil || undefined,
    terms: formParagraph(data, "terms", 3000),
    notes: formParagraph(data, "notes", 2000),
    lines,
  });
  if (result === "missing") return fail("This quotation no longer exists.");
  if (result === "locked")
    return fail("This quotation has been sent. Make a revision to change it.");
  refresh();
  return { ok: true, message: "Draft saved." };
}

export async function sendQuotationAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const to = splitEmails(formText(data, "to", 500));
  const cc = splitEmails(formText(data, "cc", 500));
  if (to.length === 0 || [...to, ...cc].some((e) => !EMAIL_PATTERN.test(e)))
    return fail("Check the email addresses.");
  const subject = formText(data, "subject", 300);
  const text = formParagraph(data, "text", 10_000);
  if (!subject || !text) return fail("Write the subject and message.");
  const result = await sendQuotation(
    await getDb(),
    formText(data, "id", 20),
    { to, cc, subject, text },
    user.name,
  );
  if (!result.ok) return fail(result.error ?? "The quotation could not be sent.");
  refresh();
  return { ok: true, message: `${result.code} sent. The enquiry is now Quoted to buyer.` };
}

export async function reviseAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const q = await getQuotation(db, formText(data, "id", 20));
  if (!q) return fail("This quotation no longer exists.");
  if (q.status !== "sent" && q.status !== "accepted" && q.status !== "expired")
    return fail("Only a sent quotation can be revised.");
  const id = await reviseQuotation(db, q.id, user.name);
  redirect(`/admin/quotations/${id}`);
}

export async function withdrawAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await withdrawQuotation(await getDb(), formText(data, "id", 20), user.name)))
    return fail("Only a sent quotation can be withdrawn.");
  refresh();
  return { ok: true, message: "Quotation withdrawn." };
}

export async function deleteDraftAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const q = await getQuotation(db, formText(data, "id", 20));
  if (!q || !(await deleteDraft(db, q.id, user.name))) return fail("Only a draft can be deleted.");
  redirect(`/admin/enquiries/${q.enquiryReference}`);
}
