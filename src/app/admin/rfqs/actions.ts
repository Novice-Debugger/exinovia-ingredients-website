"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { crmSendOptions } from "@/lib/crm/outbox";
import {
  createRfq,
  getRfq,
  MAX_RFQ_RECIPIENTS,
  parseRfqForm,
  recordReply,
  releaseStuckRecipients,
  renderRfqEmail,
  replyStatuses,
  rfqSuppliers,
  sendRfq,
  setRfqClosed,
} from "@/lib/admin/rfqs";
import { requireUser } from "@/lib/admin/session";
import { getIngredientMatcher } from "@/lib/admin/supplier-query";
import { addSupplierIngredient, parseTermsForm } from "@/lib/admin/suppliers";
import { MailConfigError } from "@/lib/mail";
import { referenceYear } from "@/lib/enquiry/reference";

/*
 * Requests for quotation. Owners and team members can send them; every action checks who is
 * signed in itself.
 */

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
const fail = (message: string): FormState => ({ ok: false, message });
const validId = (id: string) => /^\d{1,18}$/.test(id);

function mailProblem(error: unknown): FormState {
  console.error("[rfq] mail setup", error);
  return fail(
    error instanceof MailConfigError
      ? "Email sending is not set up on the server, so nothing was sent. Check the mail settings in Vercel."
      : "Something went wrong before sending, so nothing was sent. Try again.",
  );
}

/** Sends the request to the chosen suppliers, or with intent=test, one sample to yourself. */
export async function sendRfqAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseRfqForm(data, (name) => getIngredientMatcher().resolve(name));
  if (parsed.error !== undefined) return fail(parsed.error);
  const db = await getDb();
  const ids = data.getAll("supplier").map(String);
  const suppliers = (await rfqSuppliers(db, ids)).filter((s) => s.emails.length > 0);
  if (suppliers.length === 0) return fail("Choose at least one supplier with an email address.");
  if (suppliers.length > MAX_RFQ_RECIPIENTS)
    return fail(`Send to at most ${MAX_RFQ_RECIPIENTS} suppliers at a time.`);

  const sender = { name: user.name, email: user.email };
  let options;
  try {
    options = await crmSendOptions(db, sender);
  } catch (error) {
    return mailProblem(error);
  }

  if (text(data, "intent") === "test") {
    const sample = suppliers[0]!;
    const email = renderRfqEmail(
      {
        ...parsed.input,
        ref: "EI-RFQ-TEST",
        subject: `[Test] Request for quotation: ${parsed.input.ingredient.name}`,
      },
      { supplierName: sample.name, contactName: sample.contactName },
      sender,
      options.company,
    );
    try {
      await options.mailer.send({
        ...email,
        to: [user.email],
        from: options.from,
        replyTo: options.replyTo,
      });
    } catch (error) {
      console.error("[rfq] test email failed", error);
      return fail("The test email could not be sent. Check the mail settings in Vercel.");
    }
    return {
      ok: true,
      message: `Test email sent to ${user.email}, written as ${sample.name} would receive it. Nothing was sent to suppliers.`,
    };
  }

  if (data.get("confirm") !== "yes")
    return fail("Tick the box to confirm sending to these suppliers.");
  const { id } = await createRfq(
    db,
    parsed.input,
    suppliers,
    user.name,
    referenceYear(new Date(), "Asia/Kolkata"),
  );
  const result = await sendRfq(db, id, options);
  redirect(`/admin/rfqs/${id}?sent=${result.sent}&failed=${result.failed}`);
}

/** Sends to everyone this request has not reached yet (earlier errors, or a send cut short). */
export async function resendRfqAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = text(data, "rfqId");
  const db = await getDb();
  if (!validId(id) || !(await getRfq(db, id))) return fail("This request no longer exists.");
  let options;
  try {
    options = await crmSendOptions(db, { name: user.name, email: user.email });
  } catch (error) {
    return mailProblem(error);
  }
  await releaseStuckRecipients(db, id);
  const { sent, failed } = await sendRfq(db, id, options);
  refresh();
  if (sent === 0 && failed === 0)
    return { ok: true, message: "Every supplier has been sent this request." };
  return failed
    ? fail(`Sent to ${sent}. ${failed} still could not be sent; see the errors below.`)
    : { ok: true, message: `Sent to ${sent} more supplier${sent === 1 ? "" : "s"}.` };
}

/** Records a supplier's reply and quote; optionally saves the quote to their ingredient offers. */
export async function recordReplyAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const rfqId = text(data, "rfqId");
  const recipientId = text(data, "recipientId");
  const status = replyStatuses.find((s) => s === text(data, "status"));
  if (!status) return fail("Choose what the supplier replied.");
  const parsed = parseTermsForm(data);
  if (parsed.error !== undefined) return fail(parsed.error);
  if (!validId(rfqId) || !validId(recipientId)) return fail("This request no longer exists.");
  const db = await getDb();
  const rfq = await getRfq(db, rfqId);
  const recipient = rfq?.recipients.find((r) => r.id === recipientId);
  if (!rfq || !recipient) return fail("This request no longer exists.");
  if (!(await recordReply(db, rfqId, recipientId, status, parsed.terms, user.name)))
    return fail("This request has not been sent to this supplier yet.");

  let saved = "";
  if (status === "quoted" && data.get("saveOffer") === "yes") {
    if (!recipient.supplierId)
      saved = " The supplier has been deleted, so the offer was not saved.";
    else {
      await addSupplierIngredient(
        db,
        recipient.supplierId,
        rfq.ingredient,
        parsed.terms,
        user.name,
      );
      saved = ` Also saved as ${recipient.supplierName}'s offer for ${rfq.ingredient.name}.`;
    }
  }
  refresh();
  return { ok: true, message: `Saved.${saved}` };
}

export async function closeRfqAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const id = text(data, "rfqId");
  const closed = text(data, "closed") === "yes";
  if (validId(id)) await setRfqClosed(await getDb(), id, closed);
  refresh();
  return { ok: true, message: closed ? "Marked as closed." : "Reopened." };
}
