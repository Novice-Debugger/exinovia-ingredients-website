import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ActionButton, CrmForm } from "@/components/crm/crm-form";
import { btn, Card, Chip, field, mono, PageHeader, table } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { dateTime, shortDate } from "@/lib/crm/dates";
import { formatInr, lineAmount } from "@/lib/crm/quotation-math";
import { defaultQuotationEmail } from "@/lib/crm/quotation-send";
import {
  getQuotation,
  quotationStatusLabel,
  quotationTone as statusTone,
  sendProblems,
} from "@/lib/crm/quotations";
import { getSettings } from "@/lib/crm/settings";
import { cn } from "@/lib/utils";
import { deleteDraftAction, reviseAction, sendQuotationAction, withdrawAction } from "../actions";
import { QuotationEditor } from "./editor";

export async function generateMetadata({
  params,
}: PageProps<"/admin/quotations/[id]">): Promise<Metadata> {
  await connection();
  const q = await getQuotation(await getDb(), (await params).id);
  return { title: q ? q.code : "Quotation" };
}

export default async function QuotationPage({ params }: PageProps<"/admin/quotations/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const db = await getDb();
  const q = await getQuotation(db, id);
  if (!q) notFound();
  const settings = await getSettings(db);
  const draft = q.status === "draft";
  const email = await defaultQuotationEmail(db, q, user.name);
  const problems = draft ? sendProblems(q) : [];
  const pdfHref = `/api/admin/quotations/${q.id}/pdf`;

  return (
    <>
      <PageHeader
        crumbs={[
          { href: "/admin/quotations", label: "Quotations" },
          { href: `/admin/quotations/${q.id}`, label: q.code },
        ]}
        title={
          <span className="flex flex-wrap items-center gap-2">
            {q.code}
            <Chip tone={statusTone[q.displayStatus]}>{quotationStatusLabel(q.displayStatus)}</Chip>
          </span>
        }
        description={
          <>
            For <b>{q.customer.organisation || q.customer.name || "the customer"}</b> on enquiry{" "}
            <Link href={`/admin/enquiries/${q.enquiryReference}`} className={mono}>
              {q.enquiryReference}
            </Link>
            . Supplier names and costs never appear on the customer&apos;s copy.
          </>
        }
        actions={
          <>
            <a
              href={pdfHref}
              target="_blank"
              rel="noreferrer"
              className={cn(btn.base, btn.outline)}
            >
              Preview PDF
            </a>
            {!draft && (
              <a href={`${pdfHref}?download=1`} className={cn(btn.base, btn.outline)}>
                Download PDF
              </a>
            )}
          </>
        }
      />

      {draft ? (
        <>
          <Card className="p-[18px]">
            <QuotationEditor
              id={q.id}
              lines={q.lines.map((l) => ({
                key: l.id,
                id: l.id,
                kind: l.kind,
                description: l.description,
                details: l.details,
                quantity: l.quantity === undefined ? "" : String(l.quantity),
                unit: l.unit,
                cost: l.cost,
                costCurrency: l.costCurrency,
                costUnit: l.costUnit,
                supplierName: l.supplierName,
                marginPct: l.marginPct === undefined ? "" : String(l.marginPct),
                price: l.price === undefined ? "" : String(l.price),
                gstPct: String(l.gstPct),
              }))}
              customer={q.customer}
              validUntil={q.validUntil}
              terms={q.terms}
              notes={q.notes}
              defaultGst={settings.defaultGstPct}
            />
          </Card>
          <Card className="p-[18px]" aria-labelledby="send-heading">
            <h2 id="send-heading" className="font-display text-base font-bold text-crm-navy">
              Email to customer
            </h2>
            <p className="mb-3 text-[13px] text-crm-muted">
              Save the draft first. The PDF is attached; the email goes as a reply in the
              customer&apos;s thread when there is one. Sending ticks “Quote sent” and sets the
              buyer follow-up.
            </p>
            {problems.length > 0 && (
              <ul className="mb-3 rounded-[10px] bg-crm-amber-soft px-3 py-2 text-[13px] text-crm-amber">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            <CrmForm
              action={sendQuotationAction}
              submitLabel="Email to customer"
              pendingLabel="Sending…"
            >
              <input type="hidden" name="id" value={q.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className={field.label}>To</span>
                  <input name="to" defaultValue={q.customer.email} className={field.input} />
                </label>
                <label>
                  <span className={field.label}>Cc</span>
                  <input name="cc" className={field.input} />
                </label>
                <label className="sm:col-span-2">
                  <span className={field.label}>Subject</span>
                  <input name="subject" defaultValue={email.subject} className={field.input} />
                </label>
                <label className="sm:col-span-2">
                  <span className={field.label}>Message</span>
                  <textarea
                    name="text"
                    rows={8}
                    defaultValue={email.text}
                    className={field.textarea}
                  />
                </label>
              </div>
            </CrmForm>
            <div className="mt-4 border-t border-crm-row pt-3">
              <details>
                <summary className="cursor-pointer text-[13px] font-semibold text-crm-red">
                  Delete this draft…
                </summary>
                <div className="mt-2">
                  <ActionButton
                    action={deleteDraftAction}
                    fields={{ id: q.id }}
                    className={cn(btn.base, btn.danger, btn.small)}
                  >
                    Yes, delete the draft
                  </ActionButton>
                </div>
              </details>
            </div>
          </Card>
        </>
      ) : (
        <>
          <Card>
            <div className={table.wrap}>
              <table className={table.table}>
                <thead>
                  <tr className={table.headRow}>
                    <th className={table.th}>Item</th>
                    <th className={table.th}>Qty</th>
                    <th className={table.th}>Supplier cost · internal</th>
                    <th className={table.th}>Margin</th>
                    <th className={table.th}>Price to customer</th>
                    <th className={table.th}>GST</th>
                    <th className={cn(table.th, "text-right")}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {q.lines.map((l) => (
                    <tr key={l.id}>
                      <td className={table.td}>
                        <b className="text-ink">{l.description}</b>
                        {l.details && (
                          <span className="block text-xs text-crm-muted">{l.details}</span>
                        )}
                      </td>
                      <td className={table.td}>
                        {l.quantity ?? 1} {l.unit}
                      </td>
                      <td className={cn(table.td, "text-[13px]")}>
                        {l.cost !== undefined
                          ? `${l.costCurrency === "INR" ? formatInr(l.cost) : `${l.costCurrency} ${l.cost}`}/${l.costUnit}`
                          : "–"}
                        {l.supplierName && (
                          <span className="block text-xs text-crm-muted">{l.supplierName}</span>
                        )}
                      </td>
                      <td className={table.td}>
                        {l.marginPct !== undefined ? `${l.marginPct}%` : "–"}
                      </td>
                      <td className={table.td}>
                        {l.price !== undefined ? formatInr(l.price) : "–"}
                      </td>
                      <td className={table.td}>{l.gstPct}%</td>
                      <td className={cn(table.td, "text-right font-semibold")}>
                        {formatInr(lineAmount(l))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="ml-auto flex max-w-xs flex-col gap-1 px-[18px] py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-crm-muted">Subtotal</dt>
                <dd className="font-semibold">{formatInr(q.totals.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-crm-muted">GST</dt>
                <dd className="font-semibold">{formatInr(q.totals.gst)}</dd>
              </div>
              <div className="flex justify-between border-t border-crm-row pt-1">
                <dt className="font-bold">Total</dt>
                <dd className="font-display text-lg font-extrabold text-crm-navy">
                  {formatInr(q.totals.total)}
                </dd>
              </div>
            </dl>
          </Card>
          <Card className="p-[18px] text-[13.5px] text-crm-body">
            <p>
              {q.sentAt ? (
                <>
                  Sent {dateTime(q.sentAt)} to {q.sentTo.join(", ")}
                  {q.sentBy ? ` by ${q.sentBy}` : ""}.
                </>
              ) : (
                "Not sent."
              )}{" "}
              {q.validUntil && <>Valid until {shortDate(q.validUntil)}.</>}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(q.status === "sent" || q.status === "accepted") && (
                <ActionButton
                  action={reviseAction}
                  fields={{ id: q.id }}
                  className={cn(btn.base, btn.primary)}
                >
                  Make a revision ({q.code.replace(/-R\d+$/, "")}-R{q.revision + 1})
                </ActionButton>
              )}
              {q.status === "sent" && (
                <ActionButton
                  action={withdrawAction}
                  fields={{ id: q.id }}
                  className={cn(btn.base, btn.outline)}
                >
                  Withdraw
                </ActionButton>
              )}
            </div>
            <p className="mt-2 text-xs text-crm-muted">
              A revision keeps this number, copies these lines and adds any products priced since.
            </p>
          </Card>
        </>
      )}
    </>
  );
}
