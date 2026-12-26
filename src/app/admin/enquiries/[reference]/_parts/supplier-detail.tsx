import Link from "next/link";
import { Check } from "lucide-react";
import {
  recordQuoteAction,
  removeSupplierAction,
  selectQuoteAction,
  shortlistAction,
  supplierFollowUpAction,
} from "@/app/admin/enquiries/actions";
import { ActionButton, CrmForm } from "@/components/crm/crm-form";
import { Timeline } from "@/components/crm/timeline";
import { btn, Card, CardHeader, Chip, field, FollowUpText } from "@/components/crm/ui";
import { currencies, formatMoney, priceUnits } from "@/lib/admin/supplier-values";
import type { CrmEvent, EnquiryDetail } from "@/lib/crm/enquiries";
import { addDays, dateTime, todayIso } from "@/lib/crm/dates";
import type { SourcingQuote, SourcingSupplier } from "@/lib/crm/sourcing";
import { matchLabel, openStages, supplierSteps } from "@/lib/crm/values";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Composer, customerName } from "./buyer";
import { SendTo } from "./send-to";
import { quoteText, supplierStatus } from "./suppliers";

function Track({ s, quotes }: { s: SourcingSupplier; quotes: SourcingQuote[] }) {
  const reached = {
    matched: true,
    asked: Boolean(s.rfqSentAt) || ["asked", "replied", "no_reply"].includes(s.status),
    quoted: quotes.some((q) => q.status === "quoted"),
    shortlisted: s.shortlisted,
    selected: quotes.some((q) => q.selected),
  } as Record<string, boolean>;
  return (
    <ol aria-label="Supplier track" className="flex flex-wrap gap-1.5">
      {supplierSteps.map((step) => (
        <li
          key={step.id}
          className={cn(
            "inline-flex min-h-7 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold",
            reached[step.id]
              ? "border-crm-navy bg-crm-navy text-white"
              : "border-crm-line text-crm-muted",
          )}
        >
          {reached[step.id] && <Check aria-hidden="true" className="size-3" strokeWidth={3} />}
          {step.label}
          <span className="sr-only">{reached[step.id] ? " (done)" : " (not yet)"}</span>
        </li>
      ))}
    </ol>
  );
}

function QuoteForm({
  reference,
  quote,
  product,
}: {
  reference: string;
  quote: SourcingQuote;
  product: EnquiryDetail["productRows"][number];
}) {
  const listed = quote.listed;
  return (
    <details className="mt-2" open={quote.status === "asked"}>
      <summary className="cursor-pointer text-[13px] font-semibold text-primary hover:underline">
        {quote.status === "quoted" || quote.status === "not_available"
          ? "Change the answer"
          : "Record the reply"}
      </summary>
      <CrmForm action={recordQuoteAction} submitLabel="Save" small className="mt-2">
        <input type="hidden" name="reference" value={reference} />
        <input type="hidden" name="quoteId" value={quote.id} />
        <fieldset className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          <legend className="sr-only">What did the supplier answer for {product.name}?</legend>
          {(
            [
              ["quoted", "Quoted a price"],
              ["not_available", "Not available"],
              ["asked", "Still waiting"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="inline-flex items-center gap-1.5">
              <input
                type="radio"
                name="status"
                value={value}
                defaultChecked={
                  value === "quoted"
                    ? quote.status !== "not_available"
                    : value === "not_available" && quote.status === "not_available"
                }
                className="size-4"
              />
              {label}
            </label>
          ))}
        </fieldset>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.2fr_0.8fr_1fr_0.8fr_0.8fr]">
          <label>
            <span className={field.label}>Price</span>
            <input
              name="price"
              inputMode="decimal"
              defaultValue={quote.price ?? listed?.price ?? ""}
              className={cn(field.input, "h-9")}
            />
          </label>
          <label>
            <span className={field.label}>Currency</span>
            <select
              name="currency"
              defaultValue={quote.currency || listed?.currency || "INR"}
              className={cn(field.input, "h-9")}
            >
              {currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            <span className={field.label}>Per</span>
            <select
              name="priceUnit"
              defaultValue={quote.priceUnit || listed?.priceUnit || "kg"}
              className={cn(field.input, "h-9")}
            >
              {priceUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={field.label}>MOQ (kg)</span>
            <input
              name="moq"
              inputMode="decimal"
              defaultValue={quote.moqKg ?? listed?.moqKg ?? ""}
              className={cn(field.input, "h-9")}
            />
          </label>
          <label>
            <span className={field.label}>Lead (days)</span>
            <input
              name="leadDays"
              inputMode="numeric"
              defaultValue={quote.leadDays ?? ""}
              className={cn(field.input, "h-9")}
            />
          </label>
        </div>
        <label className="mt-2 block">
          <span className={field.label}>Notes</span>
          <input
            name="notes"
            defaultValue={quote.notes}
            className={cn(field.input, "h-9")}
            placeholder="e.g. ex-works, GST extra"
          />
        </label>
        <label className="mt-2 flex items-center gap-2 text-[13px] text-crm-body">
          <input type="checkbox" name="saveOffer" value="yes" className="size-4" />
          Also save this price to the supplier&apos;s product list
        </label>
      </CrmForm>
    </details>
  );
}

export function SupplierDetail({
  enquiry: e,
  supplier: s,
  quotes,
  events,
  preview,
  readPrices,
  mail,
}: {
  enquiry: EnquiryDetail;
  supplier: SourcingSupplier;
  quotes: SourcingQuote[];
  events: CrmEvent[];
  preview?: { subject: string; text: string };
  /** Figures read from the supplier's latest email, and the email composer. */
  readPrices?: ReactNode;
  mail?: ReactNode;
}) {
  const open = openStages.includes(e.stage);
  const status = supplierStatus[s.status] ?? supplierStatus.matched!;
  const today = todayIso();
  const asked = ["asked", "replied", "no_reply"].includes(s.status);
  const base = `/admin/enquiries/${e.reference}?supplier=${s.supplierId}`;
  return (
    <Card id="supplier-detail" aria-labelledby="supplier-detail-heading" className="scroll-mt-24">
      <CardHeader
        id="supplier-detail-heading"
        title={s.name}
        action={
          <Link
            href={`/admin/enquiries/${e.reference}`}
            className={cn(btn.base, btn.quiet, btn.small)}
          >
            Close
          </Link>
        }
        className="pb-1"
      />
      <div className="flex flex-col gap-4 px-[18px] pb-[18px]">
        <div className="text-[13px] text-crm-body">
          <p className="flex flex-wrap items-center gap-2">
            <Chip tone={status.tone}>{status.label}</Chip>
            {s.contactName && <span>{s.contactName}</span>}
            <Link
              href={`/admin/suppliers/${s.supplierId}`}
              className="text-primary hover:underline"
            >
              Supplier profile
            </Link>
          </p>
          <p className="mt-1 break-all text-crm-muted">
            {s.emails.join(", ") || "No email address on file"}
          </p>
          {s.rfqSentAt && (
            <p className="mt-1 text-crm-muted">Request sent {dateTime(s.rfqSentAt)}</p>
          )}
          <div className="mt-2">
            <SendTo reference={e.reference} s={s} />
          </div>
          {s.repliedAt && <p className="text-crm-muted">Replied {dateTime(s.repliedAt)}</p>}
        </div>

        <Track s={s} quotes={quotes} />

        <div className="flex flex-wrap gap-2">
          <ActionButton
            action={shortlistAction}
            fields={{
              reference: e.reference,
              supplierId: s.supplierId,
              on: s.shortlisted ? "no" : "yes",
            }}
            ariaPressed={s.shortlisted}
            className={cn(btn.base, btn.outline, btn.small)}
          >
            {s.shortlisted ? "Remove from shortlist" : "Shortlist"}
          </ActionButton>
          <Link
            href={`${base}&preview=1#rfq-preview`}
            className={cn(btn.base, btn.quiet, btn.small)}
          >
            Preview the request
          </Link>
          {open && (s.status === "matched" || s.status === "failed") && (
            <ActionButton
              action={removeSupplierAction}
              fields={{ reference: e.reference, supplierId: s.supplierId }}
              className={cn(btn.base, btn.danger, btn.small)}
            >
              Remove from this enquiry
            </ActionButton>
          )}
        </div>

        {preview && (
          <div id="rfq-preview" className="rounded-[10px] border border-crm-line bg-crm-head p-3">
            <p className="text-xs font-bold tracking-[0.08em] text-crm-muted uppercase">
              Request preview
            </p>
            <p className="mt-1 text-[13px] font-semibold text-ink">{preview.subject}</p>
            <pre className="mt-2 max-h-80 overflow-auto font-sans text-[13px] whitespace-pre-wrap text-crm-body">
              {preview.text}
            </pre>
          </div>
        )}

        {open && asked && (
          <section aria-labelledby="supplier-follow-up">
            <h3 id="supplier-follow-up" className="text-[13px] font-bold text-crm-navy">
              Follow-up
            </h3>
            <p className="mt-1 text-[13px] text-crm-body">
              {s.followUpOn ? (
                <>
                  <FollowUpText on={s.followUpOn} />
                  {s.followUpReason ? ` · ${s.followUpReason}` : ""}
                  {s.followUps ? ` · chased ${s.followUps}×` : ""}
                </>
              ) : (
                <span className="text-crm-muted">None set.</span>
              )}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {s.status !== "no_reply" && (
                <ActionButton
                  action={supplierFollowUpAction}
                  fields={{ reference: e.reference, supplierId: s.supplierId, intent: "chase" }}
                  className={cn(btn.base, btn.outline, btn.small)}
                  title="Record that you chased them; the next follow-up is set"
                >
                  I chased them
                </ActionButton>
              )}
              {s.status !== "no_reply" && s.status !== "replied" && (
                <ActionButton
                  action={supplierFollowUpAction}
                  fields={{ reference: e.reference, supplierId: s.supplierId, intent: "no-reply" }}
                  className={cn(btn.base, btn.quiet, btn.small)}
                >
                  Mark no reply
                </ActionButton>
              )}
              {s.followUpOn && (
                <ActionButton
                  action={supplierFollowUpAction}
                  fields={{ reference: e.reference, supplierId: s.supplierId, intent: "clear" }}
                  className={cn(btn.base, btn.quiet, btn.small)}
                >
                  Clear
                </ActionButton>
              )}
            </div>
            <CrmForm
              action={supplierFollowUpAction}
              submitLabel="Set date"
              small
              inline
              tone="outline"
              className="mt-2"
            >
              <input type="hidden" name="reference" value={e.reference} />
              <input type="hidden" name="supplierId" value={s.supplierId} />
              <label>
                <span className={field.label}>Date</span>
                <input
                  type="date"
                  name="on"
                  min={today}
                  defaultValue={s.followUpOn ?? addDays(today, 2)}
                  className={cn(field.input, "h-9 w-40")}
                />
              </label>
              <label className="min-w-36 flex-1">
                <span className={field.label}>Reason</span>
                <input
                  name="reason"
                  defaultValue={s.followUpReason}
                  className={cn(field.input, "h-9")}
                />
              </label>
            </CrmForm>
          </section>
        )}

        <section aria-labelledby="supplier-prices">
          <h3 id="supplier-prices" className="text-[13px] font-bold text-crm-navy">
            Prices
          </h3>
          <ul className="mt-2 flex flex-col gap-2.5">
            {e.productRows.map((p) => {
              const q = quotes.find((x) => x.productId === p.id);
              if (!q) return null;
              return (
                <li key={p.id} className="rounded-[10px] border border-crm-line px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <b className="font-semibold text-ink">{p.name}</b>
                    <Chip tone="grey" className="text-[11px]">
                      {matchLabel(q.match)}
                    </Chip>
                    <span
                      className={cn(
                        "text-[13px]",
                        q.status === "quoted" ? "font-semibold text-ink" : "text-crm-muted",
                      )}
                    >
                      {quoteText(q)}
                    </span>
                    {q.selected && <Chip tone="teal">Chosen</Chip>}
                  </div>
                  {q.listed && q.status !== "quoted" && q.listed.price !== undefined && (
                    <p className="mt-0.5 text-xs text-crm-muted">
                      On their list:{" "}
                      {formatMoney(q.listed.price, q.listed.currency, q.listed.priceUnit)}
                    </p>
                  )}
                  {q.notes && <p className="mt-0.5 text-xs text-crm-body">{q.notes}</p>}
                  {q.match === "category" ? (
                    <p className="mt-1 text-xs text-crm-muted">
                      Not on their list, so not asked. Add the supplier by hand to ask.
                    </p>
                  ) : (
                    open &&
                    p.outcome === "open" && (
                      <>
                        {q.status === "quoted" && (
                          <div className="mt-2">
                            <ActionButton
                              action={selectQuoteAction}
                              fields={{
                                reference: e.reference,
                                quoteId: q.id,
                                selected: q.selected ? "no" : "yes",
                              }}
                              ariaPressed={q.selected}
                              className={cn(
                                btn.base,
                                q.selected ? btn.quiet : btn.outline,
                                btn.small,
                              )}
                            >
                              {q.selected ? "Clear choice" : "Use this price"}
                            </ActionButton>
                          </div>
                        )}
                        {asked || q.status !== "matched" ? (
                          <QuoteForm reference={e.reference} quote={q} product={p} />
                        ) : null}
                      </>
                    )
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {readPrices}
        <section aria-labelledby="supplier-conversation">
          <h3 id="supplier-conversation" className="mb-2 text-[13px] font-bold text-crm-navy">
            Conversation with {s.name}
          </h3>
          <Composer
            reference={e.reference}
            supplierId={s.supplierId}
            label={`Note about ${s.name}, or what was said on a call`}
          />
          {mail && <div className="mt-3 flex flex-col gap-3">{mail}</div>}
          <div className="mt-3">
            <Timeline
              events={events.filter((ev) => ev.supplierId === s.supplierId)}
              names={{ customer: customerName(e), supplier: () => s.name }}
              empty="Nothing recorded with this supplier yet."
            />
          </div>
        </section>
      </div>
    </Card>
  );
}
