import Link from "next/link";
import { EmailMessage, FoldedMessage } from "@/components/crm/email-view";
import {
  recordQuoteAction,
  sendEnquiryEmailAction,
  sendThankYouAction,
} from "@/app/admin/enquiries/actions";
import { startQuotationAction } from "@/app/admin/quotations/actions";
import { ActionButton, CrmForm } from "@/components/crm/crm-form";
import { btn, Card, Chip, field, mono } from "@/components/crm/ui";
import { dateTime, shortDate } from "@/lib/crm/dates";
import { getDb } from "@/lib/admin/db";
import { emailHtml } from "@/lib/crm/email-html";
import type { CrmEmail } from "@/lib/crm/emails";
import type { EnquiryDetail } from "@/lib/crm/enquiries";
import { formatInr } from "@/lib/crm/quotation-math";
import { quotationStatusLabel, quotationTone, type QuotationSummary } from "@/lib/crm/quotations";
import type { PriceReading } from "@/lib/crm/reader";
import type { SourcingQuote } from "@/lib/crm/sourcing";
import { cn } from "@/lib/utils";

/** Email, quotation and thank-you pieces of the enquiry page. */

const replySubject = (subject: string) =>
  /^(re|aw|sv):/i.test(subject.trim()) ? subject.trim() : `Re: ${subject.trim()}`;

/** "Send an email" to the buyer or one supplier, as a reply to their latest email if any. */
export function EmailComposer({
  reference,
  to,
  supplierId,
  latest,
  defaultSubject,
  open,
  id,
}: {
  reference: string;
  to: string;
  supplierId?: string;
  latest?: CrmEmail;
  defaultSubject: string;
  /** Opened from the list's Email action. */
  open?: boolean;
  id?: string;
}) {
  return (
    <details
      id={id}
      open={open || undefined}
      className="scroll-mt-24 rounded-[12px] border border-crm-line px-3 py-2"
    >
      <summary className="cursor-pointer text-[13px] font-semibold text-primary">
        Send an email
      </summary>
      <CrmForm
        action={sendEnquiryEmailAction}
        submitLabel="Send email"
        pendingLabel="Sending…"
        small
        resetOnSuccess
        className="mt-2"
      >
        <input type="hidden" name="reference" value={reference} />
        {supplierId && <input type="hidden" name="supplierId" value={supplierId} />}
        {latest && <input type="hidden" name="replyTo" value={latest.id} />}
        <div className="grid gap-2">
          <label>
            <span className={field.label}>To</span>
            <input name="to" defaultValue={to} className={cn(field.input, "h-9")} />
          </label>
          <label>
            <span className={field.label}>Subject</span>
            <input
              name="subject"
              defaultValue={latest ? replySubject(latest.subject) : defaultSubject}
              className={cn(field.input, "h-9")}
            />
          </label>
          <label>
            <span className={field.label}>Message</span>
            <textarea name="text" rows={5} className={field.textarea} />
          </label>
        </div>
        <p className={field.hint}>
          {latest
            ? "Sent as a reply in their latest email thread."
            : "Sent from the shared mailbox."}{" "}
          Kept on this enquiry.
        </p>
      </CrmForm>
    </details>
  );
}

/**
 * Emails on one side, newest first: the newest shown in full (Outlook style), older ones folded
 * to one line. Each links to the Email page to reply, forward or flag.
 */
export async function EmailList({ emails, empty }: { emails: CrmEmail[]; empty?: string }) {
  if (emails.length === 0)
    return empty ? <p className="text-[13px] text-crm-muted">{empty}</p> : null;
  const [newest, ...older] = emails;
  const html = await emailHtml(await getDb(), newest!);
  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-[12px] border border-crm-line bg-canvas p-3.5">
        <EmailMessage
          email={newest!}
          html={html}
          actions={
            <p className="flex flex-wrap items-center gap-3 text-[13px]">
              {newest!.status === "failed" && <Chip tone="red">Not sent</Chip>}
              <Link href={`/admin/email?id=${newest!.id}`} className="font-semibold">
                Open in Email to reply or forward →
              </Link>
            </p>
          }
        />
      </div>
      {older.slice(0, 12).map((m) => (
        <FoldedMessage key={m.id} email={m} />
      ))}
      {older.length > 12 && (
        <p className="text-xs text-crm-muted">
          {older.length - 12} older emails are on the Email page.
        </p>
      )}
    </div>
  );
}

export function QuotationSection({
  enquiry,
  quotations,
}: {
  enquiry: EnquiryDetail;
  quotations: QuotationSummary[];
}) {
  const current = quotations.find((q) => q.status !== "revised" && q.status !== "withdrawn");
  const label = !current
    ? "Create quotation"
    : current.status === "draft"
      ? "Open the draft"
      : `Make a revision (${current.code.replace(/-R\d+$/, "")}-R${(Number(current.code.match(/-R(\d+)$/)?.[1] ?? 0) || 0) + 1})`;
  return (
    <div className="border-t border-crm-row px-[18px] py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[13px] font-bold text-crm-navy">Quotation to the buyer</h3>
        {current?.status === "draft" ? (
          <Link
            href={`/admin/quotations/${current.id}`}
            className={cn(btn.base, btn.primary, btn.small)}
          >
            {label}
          </Link>
        ) : (
          <CrmForm
            action={startQuotationAction}
            submitLabel={label}
            small
            inline
            tone={current ? "outline" : "primary"}
          >
            <input type="hidden" name="reference" value={enquiry.reference} />
          </CrmForm>
        )}
      </div>
      {quotations.length === 0 ? (
        <p className="mt-1 text-[13px] text-crm-muted">
          Built from the chosen (or best) supplier price for each product, with your margin and 18%
          GST. Supplier names and costs never appear on the customer&apos;s copy.
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1.5">
          {quotations.map((q) => (
            <li key={q.id} className="flex flex-wrap items-center gap-2 text-[13px]">
              <Link href={`/admin/quotations/${q.id}`} className={mono}>
                {q.code}
              </Link>
              <Chip tone={quotationTone[q.displayStatus]}>
                {quotationStatusLabel(q.displayStatus)}
              </Chip>
              <span className="font-semibold text-ink">{formatInr(q.total)}</span>
              {q.validUntil && (
                <span className="text-crm-muted">valid to {shortDate(q.validUntil)}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The thank-you note to the referrer, prepared when the order was won, waiting to be sent. */
export function ThankYouCard({ reference, draft }: { reference: string; draft: CrmEmail }) {
  return (
    <Card
      className="border-crm-amber-edge/50 bg-crm-amber-soft/40 p-[18px]"
      aria-labelledby="thanks-heading"
    >
      <h2 id="thanks-heading" className="font-display text-base font-bold text-crm-navy">
        Thank the business that referred this enquiry
      </h2>
      <p className="mb-3 text-[13px] text-crm-body">
        The order is won. This note was prepared for you to review; it is never sent automatically.
      </p>
      <CrmForm action={sendThankYouAction} submitLabel="Send thank-you" pendingLabel="Sending…">
        <input type="hidden" name="reference" value={reference} />
        <input type="hidden" name="draftId" value={draft.id} />
        <div className="grid gap-2">
          <label>
            <span className={field.label}>To</span>
            <input name="to" defaultValue={draft.to.join(", ")} className={field.input} />
          </label>
          <label>
            <span className={field.label}>Subject</span>
            <input name="subject" defaultValue={draft.subject} className={field.input} />
          </label>
          <label>
            <span className={field.label}>Message</span>
            <textarea name="text" rows={7} defaultValue={draft.body} className={field.textarea} />
          </label>
        </div>
      </CrmForm>
    </Card>
  );
}

const money = (r: PriceReading) =>
  r.price === undefined
    ? undefined
    : r.currency === "INR"
      ? `${formatInr(r.price)}/${r.priceUnit}`
      : `${r.currency} ${r.price}/${r.priceUnit}`;

/**
 * Figures read from the supplier's latest reply, per product, each with "Use these figures" (the
 * team confirms; nothing is saved by itself).
 */
export function ReadPrices({
  reference,
  email,
  quotes,
  productName,
}: {
  reference: string;
  email: CrmEmail;
  quotes: SourcingQuote[];
  productName: (productId: string) => string;
}) {
  const prices = email.reading.prices;
  if (!prices) return null;
  const rows = quotes
    .filter((q) => q.match !== "category")
    .map((q) => {
      const reading =
        prices.perProduct.find((p) => p.productId === q.productId) ??
        (quotes.filter((x) => x.match !== "category").length === 1 ? prices.overall : undefined);
      return { quote: q, reading };
    })
    .filter((r): r is { quote: SourcingQuote; reading: PriceReading } =>
      Boolean(r.reading && (r.reading.price !== undefined || r.reading.notAvailable)),
    );
  if (rows.length === 0) return null;
  return (
    <section
      className="rounded-[12px] border border-crm-teal/30 bg-crm-teal-soft/60 p-3"
      aria-labelledby="read-heading"
    >
      <h3 id="read-heading" className="text-[13px] font-bold text-crm-teal">
        Read from their email of {dateTime(email.sentAt)}
      </h3>
      <ul className="mt-2 flex flex-col gap-2">
        {rows.map(({ quote, reading }) => {
          const already = quote.status === "quoted" && quote.price === reading.price;
          return (
            <li key={quote.id} className="flex flex-wrap items-center gap-2 text-[13px]">
              <b className="text-ink">{productName(quote.productId)}:</b>
              <span className="text-crm-body">
                {reading.notAvailable
                  ? "not available"
                  : [
                      money(reading),
                      reading.leadDays !== undefined ? `${reading.leadDays} days` : "",
                      reading.moqKg !== undefined ? `MOQ ${reading.moqKg} kg` : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
              </span>
              {already ? (
                <Chip tone="green">Saved</Chip>
              ) : (
                <ActionButton
                  action={recordQuoteAction}
                  fields={{
                    reference,
                    quoteId: quote.id,
                    status: reading.notAvailable ? "not_available" : "quoted",
                    price: reading.price !== undefined ? String(reading.price) : "",
                    currency: reading.currency,
                    priceUnit: ["kg", "g", "litre", "unit"].includes(reading.priceUnit)
                      ? reading.priceUnit
                      : "kg",
                    moq: reading.moqKg !== undefined ? String(reading.moqKg) : "",
                    leadDays: reading.leadDays !== undefined ? String(reading.leadDays) : "",
                    notes: "Read from the supplier's email",
                  }}
                  className={cn(btn.base, btn.outline, btn.small)}
                >
                  Use these figures
                </ActionButton>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-crm-muted">Check against the email before using them.</p>
    </section>
  );
}
