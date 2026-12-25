import { sql, type Db } from "@/lib/admin/db";
import { formatInr } from "./quotation-math";
import { renderQuotationPdf } from "./quotation-pdf";
import { getQuotation, markQuotationSent, sendProblems, type Quotation } from "./quotations";
import { crmMailer, sendCrmEmail } from "./outbox";
import { setBuyerStep } from "./enquiries";
import { fillTemplate, getSettings } from "./settings";
import { shortDate } from "./dates";

/** The customer's copy: PDF bytes and a file name. Costs and suppliers are never included. */
export async function quotationPdf(db: Db, id: string, quotation?: Quotation) {
  const q = quotation ?? (await getQuotation(db, id));
  if (!q) return undefined;
  const settings = await getSettings(db);
  const bytes = await renderQuotationPdf({
    number: q.code,
    date: q.sentAt ?? q.createdAt,
    validUntil: q.validUntil,
    enquiryReference: q.enquiryReference,
    company: settings.company,
    customer: q.customer,
    lines: q.lines.map((l) => ({
      kind: l.kind,
      description: l.description,
      details: l.details,
      quantity: l.quantity,
      unit: l.unit,
      price: l.price,
      gstPct: l.gstPct,
    })),
    terms: q.terms,
    notes: q.notes,
  });
  return { bytes, fileName: `${q.code}.pdf` };
}

export async function defaultQuotationEmail(db: Db, q: Quotation, sender: string) {
  const settings = await getSettings(db);
  return {
    subject: `Quotation ${q.code} · ${q.enquiryReference}`,
    text: fillTemplate(settings.quoteEmailTemplate, {
      name: q.customer.name || q.customer.organisation || "Sir/Madam",
      quotation: q.code,
      reference: q.enquiryReference,
      validUntil: q.validUntil ? shortDate(q.validUntil) : "the date shown",
      total: formatInr(q.totals.total),
      sender,
    }),
  };
}

/**
 * Emails the quotation PDF to the customer (as a reply in their thread when there is one), marks
 * it sent and ticks "Quote sent" on the enquiry.
 */
export async function sendQuotation(
  db: Db,
  id: string,
  email: { to: string[]; cc: string[]; subject: string; text: string },
  actor: string,
) {
  const q = await getQuotation(db, id);
  if (!q) return { ok: false, error: "This quotation no longer exists." };
  if (q.status !== "draft") return { ok: false, error: "This quotation has already been sent." };
  const problems = sendProblems({ ...q, customer: { ...q.customer, email: email.to[0] ?? "" } });
  if (problems.length) return { ok: false, error: problems.join(" ") };
  const pdf = await quotationPdf(db, id, q);
  if (!pdf) return { ok: false, error: "The PDF could not be made." };
  // Reply in the newest buyer email thread on the enquiry, if any.
  const [parent] = await db.query(sql`
    SELECT message_id, thread_key, account_id, origin FROM emails
    WHERE enquiry_id = ${q.enquiryId} AND supplier_id IS NULL AND status IN ('received', 'sent') AND message_id <> ''
    ORDER BY sent_at DESC LIMIT 1`);
  const mailer = await crmMailer(db);
  const sent = await sendCrmEmail(
    db,
    {
      to: email.to,
      cc: email.cc,
      subject: email.subject,
      text: email.text,
      attachments: [{ filename: pdf.fileName, content: pdf.bytes, contentType: "application/pdf" }],
      replyTo: parent
        ? {
            messageId: String(parent.message_id),
            threadKey: String(parent.thread_key ?? ""),
            accountId: parent.account_id ? String(parent.account_id) : undefined,
            origin: String(parent.origin) as "gmail",
          }
        : undefined,
      category: "enquiry",
      enquiryId: q.enquiryId,
      actor,
    },
    mailer,
  );
  if (!sent.ok) return { ok: false, error: sent.error ?? "The email could not be sent." };
  await markQuotationSent(db, id, { to: email.to, emailId: sent.emailId, actor });
  await setBuyerStep(db, q.enquiryId, "quote_sent", true, actor);
  return { ok: true, code: q.code };
}
