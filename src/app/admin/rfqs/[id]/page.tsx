import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { closeRfqAction, recordReplyAction, resendRfqAction } from "@/app/admin/rfqs/actions";
import { ActionForm } from "@/components/admin/action-form";
import { SelectField, TermsFields } from "@/components/admin/supplier-fields";
import { RfqStatusBadge } from "@/components/admin/rfq-status";
import { getDb } from "@/lib/admin/db";
import { rfqCompany } from "@/lib/admin/rfq-mail";
import { describeQuote, getRfq, recipientStatuses, replyStatuses } from "@/lib/admin/rfqs";
import { requireUser } from "@/lib/admin/session";
import { labelOf } from "@/lib/admin/supplier-values";

export const metadata: Metadata = { title: "Request for quotation" };
/** Sending to the rest can take a while. */
export const maxDuration = 60;

const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export default function RfqPage({ params, searchParams }: PageProps<"/admin/rfqs/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 rounded-[14px] bg-canvas" />}>
      <RfqDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function RfqDetail({
  params,
  searchParams,
}: Pick<PageProps<"/admin/rfqs/[id]">, "params" | "searchParams">) {
  await connection();
  await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const rfq = await getRfq(await getDb(), id);
  if (!rfq) notFound();

  const count = (status: string) => rfq.recipients.filter((r) => r.status === status).length;
  const unsent = rfq.recipients.filter((r) => ["queued", "failed", "sending"].includes(r.status));
  const quoted = rfq.recipients.filter((r) => r.status === "quoted" && r.quote.price !== undefined);
  // "Lowest" only means something when every price is in the same currency and unit.
  const comparable =
    quoted.length > 1 &&
    quoted.every(
      (r) =>
        r.quote.currency === quoted[0]!.quote.currency &&
        r.quote.priceUnit === quoted[0]!.quote.priceUnit,
    );
  const lowest = comparable ? Math.min(...quoted.map((r) => r.quote.price!)) : undefined;
  const sent = Number(query.sent ?? NaN);
  const failed = Number(query.failed ?? NaN);
  const details = [
    ["Grade / specification", rfq.grade],
    ["Quantity", rfq.quantity],
    ["Delivery to", rfq.deliveryTo],
    ["Needed by", rfq.neededBy],
  ].filter(([, v]) => v);

  return (
    <>
      <Link href="/admin/rfqs" className="text-sm font-semibold text-primary hover:underline">
        ← All requests for quotation
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
          {rfq.ingredient.name}
        </h1>
        <span className="rounded-full bg-crm-head px-2 py-0.5 font-mono text-xs font-semibold text-ink">
          {rfq.ref}
        </span>
        {rfq.status === "closed" && (
          <span className="rounded-full bg-crm-head px-2 py-0.5 text-xs font-semibold text-crm-muted">
            Closed
          </span>
        )}
      </div>
      <p className="mt-1 text-xs text-ink-subtle">
        Sent {dateTime.format(rfq.createdAt)}
        {rfq.createdBy && ` by ${rfq.createdBy}`}
      </p>

      {Number.isFinite(sent) && (
        <p
          role={failed ? "alert" : "status"}
          className={
            failed
              ? "mt-4 rounded-[10px] border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-ink"
              : "mt-4 rounded-[10px] border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
          }
        >
          Sent to {sent} supplier{sent === 1 ? "" : "s"}.
          {failed > 0 &&
            ` ${failed} could not be sent; the error is shown against each one below. Fix the address on the supplier's page, then send again.`}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-[14px] border border-crm-line bg-canvas p-5">
          <h2 className="font-bold text-ink">What was asked</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
            {details.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-crm-muted">{label}</dt>
                <dd className="text-ink">{value}</dd>
              </div>
            ))}
            <dt className="text-crm-muted">Subject</dt>
            <dd className="text-ink">{rfq.subject}</dd>
          </dl>
          {rfq.message && (
            <p className="mt-3 text-sm whitespace-pre-line text-ink">{rfq.message}</p>
          )}
        </section>
        <section className="rounded-[14px] border border-crm-line bg-canvas p-5 text-sm">
          <h2 className="font-bold text-ink">Replies</h2>
          <p className="mt-2 text-crm-muted">
            {count("quoted")} quoted · {count("replied")} replied · {count("declined")} cannot
            supply · {count("sent")} awaiting reply
            {unsent.length > 0 && ` · ${unsent.length} not sent`}
          </p>
          <p className="mt-3 text-crm-muted">
            Replies arrive in the {rfqCompany.email} inbox. Search it for{" "}
            <strong className="font-mono text-ink">{rfq.ref}</strong>, then record each one below.
          </p>
          {unsent.length > 0 && (
            <ActionForm
              action={resendRfqAction}
              submitLabel={`Send to the ${unsent.length} not sent`}
              pendingLabel="Sending…"
              tone="quiet"
            >
              <input type="hidden" name="rfqId" value={rfq.id} />
            </ActionForm>
          )}
          <ActionForm
            action={closeRfqAction}
            submitLabel={rfq.status === "closed" ? "Reopen" : "Mark as closed"}
            tone="quiet"
          >
            <input type="hidden" name="rfqId" value={rfq.id} />
            <input type="hidden" name="closed" value={rfq.status === "closed" ? "no" : "yes"} />
          </ActionForm>
        </section>
      </div>

      <section aria-labelledby="suppliers-title" className="mt-8">
        <h2 id="suppliers-title" className="text-lg font-bold text-ink">
          Suppliers ({rfq.recipients.length})
        </h2>
        <p className="mt-1 text-sm text-crm-muted">Quotes first, lowest price first.</p>
        <ul className="mt-3 divide-y divide-crm-row rounded-[14px] border border-crm-line bg-canvas">
          {rfq.recipients.map((r) => {
            const canRecord = !["queued", "failed", "sending"].includes(r.status);
            return (
              <li key={r.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      {r.supplierId ? (
                        <Link
                          href={`/admin/suppliers/${r.supplierId}`}
                          className="hover:text-primary hover:underline"
                        >
                          {r.supplierName}
                        </Link>
                      ) : (
                        `${r.supplierName} (deleted)`
                      )}
                      {lowest !== undefined &&
                        r.status === "quoted" &&
                        r.quote.price === lowest && (
                          <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-strong">
                            Lowest price
                          </span>
                        )}
                    </p>
                    <p className="text-xs text-crm-muted">{r.emails.join(", ")}</p>
                    {r.status === "quoted" && (
                      <p className="mt-1 text-sm font-semibold text-ink">
                        {describeQuote(r.quote) || "Quote recorded without a price"}
                      </p>
                    )}
                    {r.quote.notes && (
                      <p className="mt-0.5 text-sm text-crm-muted">{r.quote.notes}</p>
                    )}
                    {r.error && <p className="mt-1 text-sm text-danger">{r.error}</p>}
                    <p className="mt-0.5 text-xs text-ink-subtle">
                      {r.sentAt && `Sent ${dateTime.format(r.sentAt)}`}
                      {r.repliedAt &&
                        ` · Reply recorded ${dateTime.format(r.repliedAt)}${r.updatedBy ? ` by ${r.updatedBy}` : ""}`}
                    </p>
                  </div>
                  <RfqStatusBadge status={r.status} label={labelOf(recipientStatuses, r.status)} />
                </div>
                {canRecord && (
                  <details className="mt-2">
                    <summary className="w-fit cursor-pointer text-sm font-semibold text-primary">
                      {r.status === "sent" ? "Record reply" : "Change reply"}
                    </summary>
                    <ActionForm
                      action={recordReplyAction}
                      submitLabel="Save reply"
                      reset="never"
                      className="mt-3"
                    >
                      <input type="hidden" name="rfqId" value={rfq.id} />
                      <input type="hidden" name="recipientId" value={r.id} />
                      <div className="max-w-xs">
                        <SelectField
                          label="Their reply"
                          name="status"
                          defaultValue={r.status === "sent" ? "quoted" : r.status}
                          options={replyStatuses.map((s) => ({
                            id: s,
                            label: labelOf(recipientStatuses, s),
                          }))}
                        />
                      </div>
                      <div className="mt-4">
                        <TermsFields
                          terms={{ ...r.quote, grade: r.quote.grade || rfq.grade.slice(0, 120) }}
                        />
                      </div>
                      {r.supplierId && (
                        <label className="mt-4 flex items-start gap-2 text-sm text-ink">
                          <input
                            type="checkbox"
                            name="saveOffer"
                            value="yes"
                            className="mt-0.5 size-4 accent-primary"
                          />
                          <span>
                            Also save this quote as {r.supplierName}&apos;s offer for{" "}
                            {rfq.ingredient.name}
                            <span className="block text-xs text-crm-muted">
                              Updates their price, MOQ and lead time on the supplier&apos;s page
                              (only for &ldquo;Quoted&rdquo;).
                            </span>
                          </span>
                        </label>
                      )}
                    </ActionForm>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
