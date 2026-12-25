import type { Metadata } from "next";
import Link from "next/link";
import { CrmForm } from "@/components/crm/crm-form";
import { Card, Chip, EmptyState, field, mono, PageHeader, table } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { shortDate } from "@/lib/crm/dates";
import { formatInr } from "@/lib/crm/quotation-math";
import {
  listQuotations,
  quotationStatuses,
  quotationStatusLabel,
  quotationTone as statusTone,
  type QuotationStatus,
} from "@/lib/crm/quotations";
import { cn } from "@/lib/utils";
import { startQuotationAction } from "./actions";

export const metadata: Metadata = { title: "Quotations" };

const filters: (QuotationStatus | undefined)[] = [
  undefined,
  "draft",
  "sent",
  "accepted",
  "expired",
];

export default async function QuotationsPage({ searchParams }: PageProps<"/admin/quotations">) {
  await requireUser();
  const params = await searchParams;
  const status = quotationStatuses.find((s) => s.id === params.status)?.id;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const { rows, counts } = await listQuotations(await getDb(), { status, query: q || undefined });
  return (
    <>
      <PageHeader
        title="Quotations"
        description="Prices you send to customers, built from supplier quotes."
      />
      <Card className="p-[18px]" aria-labelledby="new-heading">
        <h2 id="new-heading" className="sr-only">
          New quotation
        </h2>
        <CrmForm action={startQuotationAction} submitLabel="+ New quotation" inline>
          <label className="min-w-[240px] flex-1">
            <span className={field.label}>For enquiry</span>
            <input
              name="reference"
              required
              placeholder="EI-ENQ-2026-10023"
              className={field.input}
            />
          </label>
        </CrmForm>
        <p className={field.hint}>
          Built from the chosen (or best) supplier price for each product. An enquiry with a sent
          quotation gets a revision (R1, R2) instead.
        </p>
      </Card>
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((f) => (
          <Link
            key={f ?? "all"}
            href={f ? `/admin/quotations?status=${f}` : "/admin/quotations"}
            aria-current={status === f ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-[13px] font-semibold hover:no-underline",
              status === f
                ? "border-crm-navy bg-crm-navy text-white"
                : "border-crm-line bg-canvas text-crm-body",
            )}
          >
            {f ? quotationStatusLabel(f) : "All"} · {counts[f ?? "all"] ?? 0}
          </Link>
        ))}
        <form action="/admin/quotations" role="search" className="ml-auto min-w-[220px]">
          {status && <input type="hidden" name="status" value={status} />}
          <label htmlFor="quote-search" className="sr-only">
            Search quotations
          </label>
          <input
            id="quote-search"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Number, enquiry or customer"
            className={field.input}
          />
        </form>
      </div>
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="No quotations yet">
            Start one from an enquiry with supplier prices.
          </EmptyState>
        ) : (
          <div className={table.wrap}>
            <table className={table.table}>
              <thead>
                <tr className={table.headRow}>
                  <th className={table.th}>Quote</th>
                  <th className={table.th}>Enquiry</th>
                  <th className={table.th}>Customer</th>
                  <th className={table.th}>Items</th>
                  <th className={table.th}>Total</th>
                  <th className={table.th}>Valid to</th>
                  <th className={table.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={table.row}>
                    <td className={table.td}>
                      <Link href={`/admin/quotations/${r.id}`} className={mono}>
                        {r.code}
                      </Link>
                    </td>
                    <td className={table.td}>
                      <Link href={`/admin/enquiries/${r.enquiryReference}`} className={mono}>
                        {r.enquiryReference}
                      </Link>
                    </td>
                    <td className={table.td}>
                      <b className="text-ink">
                        {r.customer.organisation || r.customer.name || "–"}
                      </b>
                      {r.customer.deliverTo && (
                        <span className="block text-xs text-crm-muted">{r.customer.deliverTo}</span>
                      )}
                    </td>
                    <td className={cn(table.td, "max-w-[280px] text-crm-body")}>
                      {r.items || "–"}
                    </td>
                    <td className={cn(table.td, "font-semibold whitespace-nowrap")}>
                      {formatInr(r.total)}
                    </td>
                    <td className={cn(table.td, "whitespace-nowrap text-crm-muted")}>
                      {r.validUntil ? shortDate(r.validUntil) : "–"}
                    </td>
                    <td className={table.td}>
                      <Chip tone={statusTone[r.displayStatus]}>
                        {quotationStatusLabel(r.displayStatus)}
                      </Chip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
