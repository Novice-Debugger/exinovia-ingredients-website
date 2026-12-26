import { sql, type Db } from "@/lib/admin/db";
import { linkEnquiryCustomers } from "./customers";
import { getEmail, markRegistered, recordOutgoing, type CrmEmail } from "./emails";
import {
  createEnquiry,
  eventQuery,
  setBuyerStep,
  type CatalogLookup,
  type NewCrmEnquiry,
} from "./enquiries";
import { crmMailer, replySubject, sendCrmEmail } from "./outbox";
import { fillTemplate, getSettings } from "./settings";
import { refreshMatches } from "./sourcing";

/**
 * Registering an enquiry from an email (a potential enquiry, or an email captured from a file):
 * the code is generated now, the customer and referrer are linked or created, the email and its
 * thread move onto the enquiry, matching suppliers are found, and the acknowledgement goes out as
 * a reply in the same thread with the code in the subject.
 */

export interface RegisterInput extends Omit<NewCrmEnquiry, "source"> {
  emailId: string;
  sendAck: boolean;
  ackText?: string;
  thankReferrerNow: boolean;
  thankText?: string;
  /** Ticked "add as a contact of …": the buyer this person works for. */
  joinCustomerId?: string;
}

export interface RegisterResult {
  id: string;
  reference: string;
  ack?: { ok: boolean; error?: string };
  thanks?: { ok: boolean; error?: string };
}

export const ackSubject = (subject: string, reference: string) =>
  `${replySubject(subject.replace(/\s*\[EI-ENQ-[\d-]+\]\s*$/, ""))} [${reference}]`;

export function ackText(
  template: string,
  values: { name: string; reference: string; sender: string },
) {
  return fillTemplate(template, {
    name: values.name || "Sir/Madam",
    reference: values.reference,
    sender: values.sender,
  });
}

export async function registerFromEmail(
  db: Db,
  input: RegisterInput,
  catalog: CatalogLookup,
  actor: { name: string; email: string },
): Promise<RegisterResult | undefined> {
  const email = await getEmail(db, input.emailId);
  if (!email) return undefined;
  const { id, reference } = await createEnquiry(db, { ...input, source: "email" }, actor.name);
  const { customerId } = await linkEnquiryCustomers(
    db,
    id,
    { ...input.customer, city: input.deliverTo },
    input.referrer,
    actor.name,
    { joinCustomerId: input.joinCustomerId },
  );
  await markRegistered(db, email.id, id, customerId, actor.name);
  await refreshMatches(db, id, catalog);
  const result: RegisterResult = { id, reference };
  const settings = await getSettings(db);
  const mailer =
    input.sendAck || input.thankReferrerNow
      ? await crmMailer(db).catch(() => undefined)
      : undefined;

  if (input.sendAck && input.customer.email) {
    if (!mailer) result.ack = { ok: false, error: "Mail is not set up." };
    else {
      // A reply in the customer's own thread when the email came from them; a new email otherwise.
      const fromCustomer = email.fromEmail === input.customer.email.toLowerCase();
      const sent = await sendCrmEmail(
        db,
        {
          to: [input.customer.email],
          subject: ackSubject(email.subject, reference),
          text:
            input.ackText?.replace(/\[code on registering\]|\{reference\}/g, reference) ||
            ackText(settings.ackTemplate, {
              name: input.customer.name,
              reference,
              sender: actor.name,
            }),
          replyTo: fromCustomer ? email : undefined,
          category: "enquiry",
          enquiryId: id,
          customerId,
          actor: actor.name,
        },
        mailer,
      );
      result.ack = { ok: sent.ok, error: sent.error };
      if (sent.ok) {
        await db.query(
          sql`UPDATE enquiries SET ack_email_id = ${sent.emailId}, customer_acknowledgement = 'sent' WHERE id = ${id}`,
        );
        await setBuyerStep(db, id, "acknowledged", true, actor.name);
      }
    }
  }

  if (input.thankReferrerNow && input.referrer?.email && mailer) {
    const fromReferrer = email.fromEmail === input.referrer.email.toLowerCase();
    const customer = input.customer.organisation || input.customer.name || "your customer";
    const sent = await sendCrmEmail(
      db,
      {
        to: [input.referrer.email],
        subject: fromReferrer
          ? replySubject(email.subject)
          : `Thank you for the enquiry · ${reference}`,
        text:
          input.thankText ||
          `Dear ${input.referrer.business || "team"},\n\nThank you for sharing this requirement with us. We have registered it as ${reference} and will contact ${customer} directly.\n\nRegards,\n${actor.name}\nExinovia Ingredients`,
        replyTo: fromReferrer ? email : undefined,
        category: "enquiry",
        enquiryId: id,
        actor: actor.name,
      },
      mailer,
    );
    result.thanks = { ok: sent.ok, error: sent.error };
  }
  return result;
}

/** Saves only the ticked messages of an uploaded thread on the email (oldest first). */
export async function keepThreadParts(
  db: Db,
  emailId: string,
  parts: { from: string; date: string; text: string }[],
) {
  if (parts.length === 0) return;
  const body = parts
    .map((p) => `${p.from}${p.date ? ` · ${p.date}` : ""}\n${p.text.trim()}`)
    .join("\n\n――――――――\n\n");
  await db.query(sql`UPDATE emails SET body = ${body.slice(0, 100_000)} WHERE id = ${emailId}`);
}

/* ---------- Thank-you to the referrer when an order is won ---------- */

/**
 * Prepares (never sends) the thank-you note to the business that referred a won enquiry, if the
 * team ticked "Thank the business when this enquiry is won". It waits as a draft on the enquiry
 * and on the dashboard until someone reviews and sends it.
 */
export async function prepareThankYou(db: Db, enquiryId: string, actor: string) {
  const [row] = await db.query(sql`
    SELECT e.reference, e.referrer, e.thank_referrer, e.thank_you_email_id, e.contact, e.referrer_id
    FROM enquiries e WHERE e.id = ${enquiryId}`);
  if (!row || row.thank_referrer !== true || row.thank_you_email_id) return undefined;
  const referrer = (typeof row.referrer === "string" ? JSON.parse(row.referrer) : row.referrer) as {
    business: string;
    email: string;
  } | null;
  if (!referrer?.email) return undefined;
  const contact = (
    typeof row.contact === "string" ? JSON.parse(row.contact) : row.contact
  ) as Record<string, string>;
  const settings = await getSettings(db);
  const text = fillTemplate(settings.thankYouTemplate, {
    name: referrer.business || "team",
    customer: contact.organisation || contact.name || "your customer",
    reference: String(row.reference),
    sender: actor,
  });
  const emailId = await recordOutgoing(db, {
    mailbox: "",
    messageId: `<crm-${crypto.randomUUID()}@exinovia.com>`,
    fromName: "Exinovia Ingredients",
    fromEmail: "",
    to: [referrer.email],
    subject: `Thank you for your referral · ${String(row.reference)}`,
    body: text,
    category: "enquiry",
    enquiryId,
    customerId: row.referrer_id ? String(row.referrer_id) : undefined,
    status: "draft",
    actor,
  });
  await db.batch([
    sql`UPDATE enquiries SET thank_you_email_id = ${emailId} WHERE id = ${enquiryId}`,
    eventQuery(enquiryId, {
      type: "thank_you_draft",
      side: "buyer",
      note: `Thank-you note to ${referrer.business || referrer.email} prepared · review and send it`,
      actor,
      meta: { emailId },
    }),
  ]);
  return emailId;
}

export async function thankYouDraft(db: Db, enquiryId: string): Promise<CrmEmail | undefined> {
  const [row] = await db.query(
    sql`SELECT thank_you_email_id FROM enquiries WHERE id = ${enquiryId}`,
  );
  if (!row?.thank_you_email_id) return undefined;
  return getEmail(db, String(row.thank_you_email_id));
}

/** Sends a reviewed draft (subject and text as edited) and marks it sent. */
export async function sendDraft(
  db: Db,
  draftId: string,
  changes: { to: string[]; subject: string; text: string },
  actor: string,
) {
  const draft = await getEmail(db, draftId);
  if (!draft || draft.status !== "draft")
    return { ok: false, error: "This draft has already been sent." };
  const sent = await sendCrmEmail(db, {
    to: changes.to,
    subject: changes.subject,
    text: changes.text,
    category: draft.category,
    enquiryId: draft.enquiryId,
    customerId: draft.customerId,
    actor,
  });
  if (sent.ok) await db.query(sql`DELETE FROM emails WHERE id = ${draftId}`);
  if (sent.ok && draft.enquiryId)
    await db.query(
      sql`UPDATE enquiries SET thank_you_email_id = ${sent.emailId} WHERE id = ${draft.enquiryId} AND thank_you_email_id = ${draftId}`,
    );
  return sent;
}

/** Drafts waiting to be sent, for the dashboard. */
export async function pendingThankYous(db: Db) {
  const rows = await db.query(sql`
    SELECT e.reference, m.to_addrs, m.created_at FROM enquiries e JOIN emails m ON m.id = e.thank_you_email_id
    WHERE m.status = 'draft' ORDER BY m.created_at LIMIT 20`);
  return rows.map((r) => ({
    reference: String(r.reference),
    to: ((r.to_addrs as string[] | null) ?? []).join(", "),
    createdAt: new Date(r.created_at as string),
  }));
}
