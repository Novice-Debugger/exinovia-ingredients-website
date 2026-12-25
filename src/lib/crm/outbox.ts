import { company } from "@content/company";
import type { Db } from "@/lib/admin/db";
import { rfqCompany } from "@/lib/admin/rfq-mail";
import { createMailer, readMailSettings, type MailAttachment, type Mailer } from "@/lib/mail";
import { logSent, markSent, recordOutgoing, type CrmEmail, type EmailCategory } from "./emails";
import { createGmailMailer, googleConfig, sharedAccount } from "./google";

/**
 * Sending from the CRM. With contact@exinovia.com connected (Settings → Email), mail goes out
 * through Gmail, so it shows in that mailbox's Sent folder and replies come back into the CRM by
 * themselves. Otherwise the website's mail service sends it, from "Exinovia Ingredients", with
 * replies to contact@exinovia.com. Every email sent is stored on the enquiry.
 */

const addressOf = (from: string) => from.match(/<([^>]+)>/)?.[1]?.trim() ?? from.trim();

export interface CrmMailer {
  mailer: Mailer;
  from: string;
  fromEmail: string;
  replyTo?: string;
  accountId?: string;
  viaGmail: boolean;
}

export async function crmMailer(db: Db): Promise<CrmMailer> {
  const config = googleConfig();
  const account = config ? await sharedAccount(db) : undefined;
  if (config && account && !account.lastError)
    return {
      mailer: createGmailMailer(db, config, account),
      from: `${company.name} <${account.email}>`,
      fromEmail: account.email,
      accountId: account.id,
      viaGmail: true,
    };
  const settings = readMailSettings();
  const fromEmail = addressOf(process.env.RFQ_FROM?.trim() || settings.from);
  return {
    mailer: createMailer(settings.provider),
    from: process.env.RFQ_FROM?.trim() || `${company.name} <${fromEmail}>`,
    fromEmail,
    replyTo: process.env.RFQ_REPLY_TO?.trim() || company.contact.email,
    viaGmail: false,
  };
}

/** Options for sending requests for quotation (same shape as the price-request pages use). */
export async function crmSendOptions(db: Db, sender: { name: string; email: string }) {
  const m = await crmMailer(db);
  return {
    mailer: m.mailer,
    from: m.from,
    replyTo: m.replyTo ?? m.fromEmail,
    sender,
    company: rfqCompany,
    accountId: m.accountId,
    fromEmail: m.fromEmail,
  };
}

export const newMessageId = () => `<crm-${crypto.randomUUID()}@exinovia.com>`;

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

export const textToHtml = (text: string) =>
  `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1d2b3a">${text
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 12px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("")}</div>`;

export const replySubject = (subject: string) =>
  /^(re|aw|sv):/i.test(subject.trim()) ? subject.trim() : `Re: ${subject.trim() || "(no subject)"}`;

export interface SendInput {
  to: string[];
  cc?: string[];
  subject: string;
  text: string;
  attachments?: MailAttachment[];
  /** Replying in a thread: the email being answered. */
  replyTo?: Pick<CrmEmail, "messageId" | "threadKey" | "accountId" | "origin">;
  category: EmailCategory;
  enquiryId?: string;
  supplierId?: string;
  customerId?: string;
  actor: string;
}

export interface SendResult {
  ok: boolean;
  emailId: string;
  error?: string;
  viaGmail: boolean;
}

/** Sends one email and stores it (as sent or failed). Never throws for delivery problems. */
export async function sendCrmEmail(
  db: Db,
  input: SendInput,
  mailer?: CrmMailer,
): Promise<SendResult> {
  const m = mailer ?? (await crmMailer(db));
  const messageId = newMessageId();
  const parent = input.replyTo;
  // Gmail keeps a reply in the conversation only with that mailbox's own thread id.
  const gmailThread =
    m.viaGmail &&
    parent &&
    parent.accountId === m.accountId &&
    parent.threadKey &&
    !parent.threadKey.startsWith("<")
      ? parent.threadKey
      : undefined;
  const emailId = await recordOutgoing(db, {
    accountId: m.accountId,
    mailbox: m.fromEmail,
    threadKey: parent?.threadKey,
    messageId,
    inReplyTo: parent?.messageId,
    fromName: company.name,
    fromEmail: m.fromEmail,
    to: input.to,
    cc: input.cc,
    subject: input.subject,
    body: input.text,
    attachments: input.attachments?.map((a) => ({
      name: a.filename,
      type: a.contentType,
      size: a.content.byteLength,
    })),
    category: input.category,
    enquiryId: input.enquiryId,
    supplierId: input.supplierId,
    customerId: input.customerId,
    status: "sending",
    actor: input.actor,
  });
  try {
    const sent = await m.mailer.send({
      to: input.to,
      cc: input.cc,
      from: m.from,
      replyTo: m.replyTo,
      subject: input.subject,
      text: input.text,
      html: textToHtml(input.text),
      attachments: input.attachments,
      messageId,
      inReplyTo: parent?.messageId || undefined,
      references: parent?.messageId ? [parent.messageId] : undefined,
      threadId: gmailThread,
    });
    await markSent(db, emailId, { externalId: sent?.id, threadKey: sent?.threadId });
    if (input.enquiryId)
      await logSent(db, emailId, input.enquiryId, {
        supplierId: input.supplierId,
        to: input.to,
        subject: input.subject,
        body: input.text,
        actor: input.actor,
      });
    return { ok: true, emailId, viaGmail: m.viaGmail };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[crm] email failed", message);
    await markSent(db, emailId, { error: message });
    return { ok: false, emailId, error: message, viaGmail: m.viaGmail };
  }
}
