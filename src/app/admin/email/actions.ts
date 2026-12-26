"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { getIngredientMatcher } from "@/lib/admin/supplier-query";
import { EMAIL_PATTERN, splitEmails } from "@/lib/admin/supplier-values";
import {
  addSupplierIngredient,
  createSupplier,
  getSupplier,
  parseSupplierForm,
} from "@/lib/admin/suppliers";
import { catalogLookup, crmReader } from "@/lib/crm/catalog";
import {
  deleteCapture,
  dismissEmail,
  getEmail,
  ingestMessage,
  linkEmail,
  linkEmailToSupplier,
  markPotential,
  setSenderKind,
} from "@/lib/crm/emails";
import { changeEmailState } from "@/lib/crm/mail-labels";
import { enquiryIdOf, validId } from "@/lib/crm/enquiries";
import {
  customerFromForm,
  formParagraph,
  formText,
  productsFromForm,
  referrerFromForm,
} from "@/lib/crm/form-values";
import { EmailFileError, parsePasted, parseUpload, splitThread } from "@/lib/crm/mail/parse";
import { replySubject, sendCrmEmail } from "@/lib/crm/outbox";
import { priceListFrom } from "@/lib/crm/price-list";
import { keepThreadParts, registerFromEmail } from "@/lib/crm/register";
import { getSettings } from "@/lib/crm/settings";

const fail = (message: string): FormState => ({ ok: false, message });
const done = (message: string): FormState => {
  refresh();
  return { ok: true, message };
};

const MAX_UPLOAD = 4 * 1024 * 1024;

/**
 * Capture from email: a .eml / .msg file or pasted text is read and kept as a potential enquiry
 * (no code yet); the page then shows it with the register panel filled in.
 */
export async function captureAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const file = data.get("file");
  const pasted = String(data.get("pasted") ?? "").trim();
  let message;
  let origin: "upload" | "paste" = "upload";
  try {
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_UPLOAD)
        return fail(
          "The file is larger than 4 MB. Forward the email to yourself and save it again without large attachments.",
        );
      message = await parseUpload(file.name, new Uint8Array(await file.arrayBuffer()));
    } else if (pasted) {
      if (pasted.length > 200_000)
        return fail("The pasted text is too long. Paste just the email thread.");
      message = parsePasted(pasted);
      origin = "paste";
    } else return fail("Choose a .msg or .eml file, or paste the email text.");
  } catch (error) {
    return fail(
      error instanceof EmailFileError ? error.message : "This file could not be read as an email.",
    );
  }
  if (!message.text.trim() && !message.subject.trim())
    return fail("This email has no text to read.");
  const db = await getDb();
  const result = await ingestMessage(
    db,
    { ...message, messageId: origin === "paste" ? "" : message.messageId },
    {
      origin,
      mailbox: "",
      captureId: crypto.randomUUID(),
      actor: user.name,
      settings: await getSettings(db),
      reader: crmReader(),
      captureOnly: true,
      priceList: priceListFrom(message.attachments),
    },
  );
  if (result.duplicate && result.enquiryId) {
    const email = await getEmail(db, result.id);
    if (email?.enquiryReference)
      redirect(`/admin/enquiries/${email.enquiryReference}?view=all&already=1`);
  }
  redirect(`/admin/capture?email=${result.id}`);
}

export async function discardCaptureAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const email = await getEmail(await getDb(), formText(data, "emailId", 20));
  if (email?.captureId && !email.enquiryId) await deleteCapture(await getDb(), email.captureId);
  redirect("/admin/capture");
}

/** Registers an email as an enquiry (from Potential enquiries, Email or Capture). */
export async function registerEmailAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const emailId = formText(data, "emailId", 20);
  const email = await getEmail(db, emailId);
  if (!email) return fail("This email is no longer here. Reload the page.");
  if (email.enquiryId) return fail(`This email is already on ${email.enquiryReference}.`);
  const customer = customerFromForm(data);
  if (customer.error) return fail(customer.error);
  const referrer = referrerFromForm(data);
  if (referrer.error) return fail(referrer.error);
  const catalog = catalogLookup();
  const products = productsFromForm(data, catalog);
  if (products.error) return fail(products.error);
  const sendAck = data.get("sendAck") === "yes";
  if (sendAck && !customer.customer.email)
    return fail("Add the customer's email to send the acknowledgement, or untick it.");

  // Uploaded threads: keep only the ticked messages.
  if (email.captureId && data.has("partsShown")) {
    const ticked = new Set(data.getAll("part").map(String));
    const parts = splitThread({ ...email, date: email.sentAt, text: email.body });
    const kept = parts.filter((_, i) => ticked.has(String(i)));
    if (kept.length === 0) return fail("Tick at least one message to keep.");
    if (kept.length < parts.length)
      await keepThreadParts(
        db,
        email.id,
        kept.map((p) => ({ from: p.fromName || p.fromEmail, date: p.date, text: p.text })),
      );
  }

  const owner = formText(data, "owner");
  const result = await registerFromEmail(
    db,
    {
      emailId,
      type: referrer.referrer ? "reference" : "fresh",
      customer: customer.customer,
      referrer: referrer.referrer,
      thankReferrer: data.get("thankReferrer") === "yes",
      deliverTo: formText(data, "deliverTo", 160),
      neededBy: formText(data, "neededBy", 80),
      message: formParagraph(data, "message"),
      products: products.products,
      ownerId: validId(owner) ? owner : user.id,
      sendAck,
      ackText: formParagraph(data, "ackText", 3000),
      thankReferrerNow: data.get("thankNow") === "yes",
    },
    catalog,
    user,
  );
  if (!result) return fail("This email is no longer here. Reload the page.");
  const ack = result.ack ? (result.ack.ok ? "sent" : "failed") : "none";
  redirect(`/admin/enquiries/${result.reference}?created=1&ack=${ack}`);
}

/** Adds an email (and its uploaded thread) to an enquiry that is already registered. */
export async function addToEnquiryAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const email = await getEmail(db, formText(data, "emailId", 20));
  if (!email) return fail("This email is no longer here. Reload the page.");
  const reference = formText(data, "reference", 40).toUpperCase();
  const enquiryId = await enquiryIdOf(db, reference);
  if (!enquiryId)
    return fail(
      `No enquiry ${reference || "with that code"}. Check the code, e.g. EI-ENQ-2026-10023.`,
    );
  await linkEmail(db, email.id, enquiryId, email.supplierId, await getSettings(db), user.name);
  if (formText(data, "go") === "yes") redirect(`/admin/enquiries/${reference}?view=all`);
  return done(`Added to ${reference}.`);
}

export async function dismissEmailAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = formText(data, "emailId", 20);
  if (!(await dismissEmail(await getDb(), id, user.name)))
    return fail("This email is no longer here.");
  return done("Marked as not an enquiry.");
}

export async function restorePotentialAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  await markPotential(await getDb(), formText(data, "emailId", 20));
  return done("Back in potential enquiries.");
}

/** Replies from the CRM, in the same thread. */
/**
 * Reply, Reply all or Forward. A reply stays in the same thread; a forward starts a new one with
 * the original message quoted below (attachments are not forwarded).
 */
export async function replyEmailAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const email = await getEmail(db, formText(data, "emailId", 20));
  if (!email) return fail("This email is no longer here. Reload the page.");
  const forward = data.get("mode") === "forward";
  const typed = formParagraph(data, "text", 20_000);
  if (!typed && !forward) return fail("Write your reply first.");
  const to = splitEmails(formText(data, "to", 500));
  if (to.length === 0 || to.some((t) => !EMAIL_PATTERN.test(t)))
    return fail("Check the To address.");
  const cc = splitEmails(formText(data, "cc", 500));
  if (cc.some((t) => !EMAIL_PATTERN.test(t))) return fail("Check the Cc address.");
  const text = forward
    ? [
        typed,
        "",
        "---------- Forwarded message ---------",
        `From: ${email.fromName ? `${email.fromName} <${email.fromEmail}>` : email.fromEmail}`,
        `Date: ${email.sentAt.toUTCString()}`,
        `Subject: ${email.subject}`,
        `To: ${email.to.join(", ")}`,
        "",
        email.body,
      ]
        .join("\n")
        .trim()
    : typed;
  const result = await sendCrmEmail(db, {
    to,
    cc: cc.length ? cc : undefined,
    subject: forward
      ? `Fwd: ${email.subject.replace(/^(fwd?|fw):\s*/i, "")}`
      : replySubject(email.subject),
    text,
    replyTo: forward ? undefined : email,
    category: email.category === "potential" ? "customer" : email.category,
    enquiryId: email.enquiryId,
    supplierId: email.supplierId,
    customerId: email.customerId,
    actor: user.name,
  });
  if (!result.ok)
    return fail(`The reply could not be sent: ${result.error ?? "check the mail settings"}.`);
  const what = forward ? "Forwarded" : "Reply sent";
  return done(result.viaGmail ? `${what} from Gmail.` : `${what}.`);
}

/** Flag or Mark unread (and back), in the CRM and, when the mailbox allows it, in Gmail. */
export async function emailStateAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const db = await getDb();
  const email = await getEmail(db, formText(data, "emailId", 20));
  if (!email) return fail("This email is no longer here. Reload the page.");
  const what = data.get("what");
  const on = data.get("on") === "1";
  if (what !== "flagged" && what !== "unread") return fail("Choose Flag or Mark unread.");
  const result = await changeEmailState(db, email, { [what]: on });
  const label =
    what === "flagged" ? (on ? "Flagged" : "Flag removed") : on ? "Marked unread" : "Marked read";
  if (result.gmail === "updated") return done(`${label}, in Gmail too.`);
  if (result.gmail === "not-allowed")
    return done(`${label} in the CRM. Reconnect the mailbox in Settings to change Gmail too.`);
  if (result.gmail === "failed")
    return done(`${label} in the CRM. Gmail could not be updated: ${result.error ?? "try again"}.`);
  return done(`${label}.`);
}

/** "Sorted as": corrects the scan when it took a buyer for a supplier, or the other way round. */
export async function setSenderKindAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const db = await getDb();
  const email = await getEmail(db, formText(data, "emailId", 20));
  if (!email) return fail("This email is no longer here. Reload the page.");
  const kind = data.get("kind");
  if (kind !== "buyer" && kind !== "supplier" && kind !== "manufacturer")
    return fail("Choose buyer, supplier or manufacturer.");
  await setSenderKind(db, email.id, kind);
  return done(kind === "buyer" ? "Sorted as a new buyer." : `Sorted as a new ${kind}.`);
}

/**
 * Capture as supplier / manufacturer: creates the supplier from the email's sender details and,
 * if ticked, adds the products read from an attached price list.
 */
export async function createSupplierFromEmailAction(
  _: FormState,
  data: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const email = await getEmail(db, formText(data, "emailId", 20));
  if (!email) return fail("This email is no longer here. Reload the page.");
  const existing = formText(data, "supplierId", 20);
  let supplierId: string;
  if (existing) {
    if (!validId(existing) || !(await getSupplier(db, existing))) return fail("Choose a supplier.");
    supplierId = existing;
  } else {
    const parsed = parseSupplierForm(data);
    if (parsed.error !== undefined) return fail(parsed.error);
    const categories = data.getAll("category").map(String).filter(Boolean);
    supplierId = await createSupplier(
      db,
      {
        ...parsed.input,
        notes: [parsed.input.notes, categories.length ? `Categories: ${categories.join(", ")}` : ""]
          .filter(Boolean)
          .join("\n"),
      },
      user.name,
    );
  }
  let added = 0;
  if (data.get("importPriceList") === "yes" && email.reading.priceList?.length) {
    const matcher = getIngredientMatcher();
    for (const row of email.reading.priceList.slice(0, 300)) {
      const resolved = matcher.resolve(row.name);
      if (!resolved) continue;
      await addSupplierIngredient(
        db,
        supplierId,
        resolved,
        {
          grade: "",
          price: row.price,
          currency: "INR",
          priceUnit: /^(g|gm|gram)/i.test(row.unit) ? "g" : /^l/i.test(row.unit) ? "litre" : "kg",
          notes: row.cas
            ? `CAS ${row.cas} · from ${email.subject.slice(0, 80)}`
            : `From ${email.subject.slice(0, 80)}`,
        },
        user.name,
      );
      added++;
    }
  }
  await linkEmailToSupplier(db, email.id, supplierId, user.name);
  redirect(`/admin/suppliers/${supplierId}?created=1${added ? `&products=${added}` : ""}`);
}
