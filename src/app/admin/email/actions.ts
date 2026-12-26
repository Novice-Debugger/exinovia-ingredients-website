"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/admin/action-form";
import type { MatchState } from "@/components/crm/match-dialog";
import { fillSupplierFrom, matchStep, readMatchDecision, supplierProbe } from "@/lib/crm/contacts";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { EMAIL_PATTERN, splitEmails } from "@/lib/admin/supplier-values";
import { createSupplier, getSupplier, parseSupplierForm } from "@/lib/admin/suppliers";
import { catalogLookup, crmReader } from "@/lib/crm/catalog";
import {
  deleteCapture,
  dismissEmail,
  getEmail,
  ingestMessage,
  linkEmail,
  linkEmailToSupplier,
  markParty,
  markPotential,
  mailParties,
  ownAddresses,
  setSenderKind,
  type MailParty,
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
import { claudeConfigured } from "@/lib/crm/claude";
import {
  acceptEmail,
  addIngredientsToSupplier,
  ingredientsFromForm,
  keptFields,
  markKept,
  readEmailNow,
  readingOf,
} from "@/lib/crm/claude-capture";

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
  if (!result.duplicate && result.category === "potential" && claudeConfigured()) {
    const settings = await getSettings(db);
    const files = message.attachments
      .filter((a) => a.content)
      .map((a) => ({ name: a.name, type: a.type, content: a.content! }));
    const email = await getEmail(db, result.id);
    if (email && settings.claudeOnArrival)
      await readEmailNow(db, email, settings, { attachments: files });
  }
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
      joinCustomerId: validId(formText(data, "joinCustomer", 20))
        ? formText(data, "joinCustomer", 20)
        : undefined,
    },
    catalog,
    user,
  );
  if (!result) return fail("This email is no longer here. Reload the page.");
  if (email.reading.claude?.by === "claude") {
    const reading = email.reading.claude;
    await markKept(
      db,
      email,
      reading,
      keptFields(reading, {
        company: customer.customer.organisation ?? "",
        poc: customer.customer.name ?? "",
        email: customer.customer.email ?? "",
        phone: customer.customer.phone ?? "",
        city: formText(data, "deliverTo", 160),
        products: data
          .getAll("productName")
          .map(String)
          .filter((n) => n.trim()),
      }),
    );
  }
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

/**
 * "This conversation is with a buyer / supplier / manufacturer": marks the whole email trail and,
 * if ticked, later emails with the same person.
 */
export async function markPartyAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const email = await getEmail(db, formText(data, "emailId", 20));
  if (!email) return fail("This email is no longer here. Reload the page.");
  const value = String(data.get("party") ?? "");
  const party = mailParties.includes(value as MailParty) ? (value as MailParty) : undefined;
  if (!party && value !== "clear") return fail("Choose buyer, supplier or manufacturer.");
  const result = await markParty(db, email, party, {
    future: data.get("future") === "yes",
    own: await ownAddresses(db),
    actor: user.name,
  });
  if (!party) return done("Mark removed from this conversation.");
  const label = party === "buyer" ? "a buyer" : `a ${party}`;
  return done(
    `Marked as ${label}: ${result.emails} email${result.emails === 1 ? "" : "s"}${
      result.address ? `, and later emails from ${result.address}` : ""
    }.`,
  );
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
  _: MatchState,
  data: FormData,
): Promise<MatchState> {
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
    const input = {
      ...parsed.input,
      notes: [parsed.input.notes, categories.length ? `Categories: ${categories.join(", ")}` : ""]
        .filter(Boolean)
        .join("\n"),
    };
    // Probably a supplier already here (same email, domain, GSTIN, phone or name): ask first.
    const step = await matchStep(db, "supplier", data, supplierProbe(input));
    if ("ask" in step) return { ok: false, matches: step.ask };
    if (step.into) {
      supplierId = step.into;
      await fillSupplierFrom(db, supplierId, input, user.name);
    } else supplierId = await createSupplier(db, input, user.name);
  }
  const added = await addIngredientsToSupplier(
    db,
    supplierId,
    ingredientsFromForm(data),
    `from the email ${email.subject.slice(0, 60)}`,
    user.name,
  );
  await linkEmailToSupplier(db, email.id, supplierId, user.name);
  redirect(`/admin/suppliers/${supplierId}?created=1${added ? `&products=${added}` : ""}`);
}

/* ---------- Potential new: Claude capture ---------- */

const emailIds = (data: FormData) =>
  [...new Set(data.getAll("emailId").map(String))].filter((id) => validId(id)).slice(0, 50);

/**
 * Accept (one or a batch): each buyer becomes an enquiry with its code, each supplier or
 * manufacturer is added with its ingredients, and "not an enquiry" emails are set aside.
 */
export async function acceptEmailsAction(_: MatchState, data: FormData): Promise<MatchState> {
  const user = await requireUser();
  const db = await getDb();
  const ids = emailIds(data);
  if (ids.length === 0) return fail("Tick at least one email.");
  const settings = await getSettings(db);
  const sendAck = data.get("sendAck") === "yes";
  let enquiries = 0;
  let suppliers = 0;
  let skipped = 0;
  const problems: string[] = [];
  let only: string | undefined;
  for (const id of ids) {
    const email = await getEmail(db, id);
    if (!email) continue;
    const result = await acceptEmail(db, email, settings, user, {
      sendAck,
      matchDecision: ids.length === 1 ? readMatchDecision(data) : "",
    });
    if (!result.ok) {
      // One email: ask in the pop-up whether it is that supplier.
      if (ids.length === 1 && result.matches) return { ok: false, matches: result.matches };
      problems.push(`${email.fromName || email.fromEmail}: ${result.error}`);
      continue;
    }
    if (result.kind === "enquiry") {
      enquiries++;
      only = `/admin/enquiries/${result.reference}?created=1&ack=${result.ack === undefined ? "none" : result.ack ? "sent" : "failed"}`;
    } else if (result.kind === "supplier") {
      suppliers++;
      only = `/admin/suppliers/${result.supplierId}?created=1&products=${result.ingredients}`;
    } else skipped++;
  }
  if (ids.length === 1 && only && problems.length === 0 && data.get("go") === "yes") redirect(only);
  const parts = [
    enquiries ? `${enquiries} ${enquiries === 1 ? "enquiry" : "enquiries"} created` : "",
    suppliers ? `${suppliers} ${suppliers === 1 ? "supplier" : "suppliers"} added` : "",
    skipped ? `${skipped} set aside` : "",
  ].filter(Boolean);
  if (parts.length === 0) return fail(problems.join(" · ") || "Nothing was accepted.");
  refresh();
  return {
    ok: true,
    message: `${parts.join(", ")}.${problems.length ? ` Not accepted: ${problems.join(" · ")}` : ""}`,
  };
}

/** Skip: the ticked emails leave Potential new without being added (undo from Email). */
export async function skipEmailsAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const ids = emailIds(data);
  if (ids.length === 0) return fail("Tick at least one email.");
  for (const id of ids) await dismissEmail(db, id, user.name);
  return done(`${ids.length} ${ids.length === 1 ? "email" : "emails"} skipped.`);
}

/** Read again: Claude reads the email (and its attachments) once more. */
export async function readAgainAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const db = await getDb();
  const email = await getEmail(db, formText(data, "emailId", 20));
  if (!email) return fail("This email is no longer here. Reload the page.");
  const settings = await getSettings(db);
  const result = await readEmailNow(db, email, settings);
  if (!result.ok) return fail(result.error ?? "Claude could not read this email.");
  const r = readingOf(
    { ...email, reading: { ...email.reading, claude: result.reading } },
    settings,
  );
  return done(
    r.type === "buyer_fresh" || r.type === "buyer_reference"
      ? `Read again: ${r.read} of ${r.of} fields.`
      : "Read again.",
  );
}
