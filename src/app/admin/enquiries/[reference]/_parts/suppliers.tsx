import Link from "next/link";
import {
  addSupplierAction,
  findSuppliersAction,
  selectQuoteAction,
  sendRfqsAction,
} from "@/app/admin/enquiries/actions";
import { ActionButton, CrmForm } from "@/components/crm/crm-form";
import {
  btn,
  Card,
  CardHeader,
  Chip,
  field,
  FollowUpText,
  table,
  type Tone,
} from "@/components/crm/ui";
import type { EnquiryDetail } from "@/lib/crm/enquiries";
import { shortDate } from "@/lib/crm/dates";
import {
  bestQuotes,
  fewestSuppliers,
  type RecentPrice,
  type Sourcing,
  type SourcingQuote,
  type SourcingSupplier,
} from "@/lib/crm/sourcing";
import { formatMoney } from "@/lib/admin/supplier-values";
import { openStages } from "@/lib/crm/values";
import { cn } from "@/lib/utils";

export const supplierStatus: Record<string, { label: string; tone: Tone }> = {
  matched: { label: "Matched", tone: "blue" },
  sending: { label: "Sending…", tone: "grey" },
  asked: { label: "Asked · waiting", tone: "amber" },
  failed: { label: "Not sent", tone: "red" },
  replied: { label: "Replied", tone: "green" },
  no_reply: { label: "No reply", tone: "grey" },
  removed: { label: "Removed", tone: "grey" },
};

/** Suppliers that only list other ingredients in the same category: suggestions, not matches. */
export function splitSuppliers(sourcing: Sourcing) {
  const live = sourcing.suppliers.filter((s) => s.status !== "removed");
  const categoryOnly = new Set(
    live
      .filter((s) => {
        const mine = sourcing.quotes.filter((q) => q.supplierId === s.supplierId);
        return mine.length > 0 && mine.every((q) => q.match === "category");
      })
      .map((s) => s.supplierId),
  );
  return {
    matched: live.filter((s) => !categoryOnly.has(s.supplierId)),
    suggestions: live.filter((s) => categoryOnly.has(s.supplierId)),
  };
}

const hours = (h?: number) =>
  h === undefined
    ? ""
    : h < 24
      ? `usually replies within ${Math.max(1, Math.round(h))} h`
      : `usually replies in ${Math.round(h / 24)} d`;

export function quoteText(q: SourcingQuote) {
  if (q.status === "quoted")
    return q.price === undefined ? "Quoted" : formatMoney(q.price, q.currency, q.priceUnit);
  if (q.status === "not_available") return "Not available";
  if (q.status === "no_reply") return "No reply";
  if (q.status === "asked") return "Waiting";
  return q.listed?.price !== undefined
    ? `Listed ${formatMoney(q.listed.price, q.listed.currency, q.listed.priceUnit)}`
    : "Not asked";
}

function SupplierRow({
  s,
  enquiry,
  quotes,
  products,
  canSend,
  active,
}: {
  s: SourcingSupplier;
  enquiry: EnquiryDetail;
  quotes: SourcingQuote[];
  products: number;
  canSend: boolean;
  active: boolean;
}) {
  const status = supplierStatus[s.status] ?? supplierStatus.matched!;
  const covers = quotes.filter((q) => q.match !== "category").length;
  const exact = quotes.some((q) => q.match === "cas" || q.match === "exact");
  const priced = quotes.filter((q) => q.status === "quoted").length;
  const id = `supplier-${s.supplierId}`;
  return (
    <li
      className={cn(
        "flex items-start gap-3 border-t border-crm-row px-[18px] py-3",
        active && "bg-crm-blue-soft/60",
      )}
    >
      {canSend ? (
        <input
          id={id}
          type="checkbox"
          name="supplier"
          value={s.supplierId}
          defaultChecked={s.status === "matched"}
          className="mt-1 size-4 shrink-0"
        />
      ) : (
        <span aria-hidden="true" className="size-4 shrink-0" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <label htmlFor={canSend ? id : undefined} className="font-semibold break-words text-ink">
            {s.name}
          </label>
          <Chip tone={status.tone}>{status.label}</Chip>
          {s.shortlisted && <Chip tone="teal">Shortlisted</Chip>}
        </div>
        <p className="mt-0.5 text-xs text-crm-muted">
          {[s.city, s.state].filter(Boolean).join(", ") || "Location not given"} · {covers} of{" "}
          {products} product{products === 1 ? "" : "s"}
          {exact ? " · exact match" : ""}
          {priced ? ` · ${priced} priced` : ""}
          {s.typicalReplyHours !== undefined ? ` · ${hours(s.typicalReplyHours)}` : ""}
        </p>
        {s.status === "failed" && s.error && <p className="mt-1 text-xs text-crm-red">{s.error}</p>}
        {s.emails.length === 0 && s.status === "matched" && (
          <p className="mt-1 text-xs text-crm-red">
            No email address on file: add one to the supplier first.
          </p>
        )}
        {s.followUpOn && (
          <p className="mt-1 text-xs">
            <FollowUpText on={s.followUpOn} prefix="Follow-up" />
            {s.followUps ? ` · chased ${s.followUps}×` : ""}
          </p>
        )}
      </div>
      <Link
        href={`/admin/enquiries/${enquiry.reference}?supplier=${s.supplierId}#supplier-detail`}
        className={cn(btn.base, btn.quiet, btn.small, "shrink-0")}
        aria-label={`Open ${s.name}`}
      >
        Open
      </Link>
    </li>
  );
}

function Grid({
  enquiry: e,
  sourcing,
  suppliers,
}: {
  enquiry: EnquiryDetail;
  sourcing: Sourcing;
  suppliers: SourcingSupplier[];
}) {
  const asked = suppliers.filter(
    (s) =>
      s.rfqSentAt ||
      sourcing.quotes.some((q) => q.supplierId === s.supplierId && q.status !== "matched"),
  );
  if (asked.length === 0 || e.productRows.length === 0) return null;
  const best = bestQuotes(sourcing.quotes);
  const plan = fewestSuppliers(sourcing.quotes);
  const quoteOf = (supplierId: string, productId: string) =>
    sourcing.quotes.find((q) => q.supplierId === supplierId && q.productId === productId);
  const bestIds = [...best.values()];
  const selectedIds = sourcing.quotes.filter((q) => q.selected).map((q) => q.id);
  const nameOf = (id: string) => suppliers.find((s) => s.supplierId === id)?.name ?? "Supplier";
  return (
    <div className="border-t border-crm-row">
      <CardHeader title="Prices by product" className="pb-2" />
      <div className={table.wrap}>
        <table className={cn(table.table, "min-w-[520px]")}>
          <caption className="sr-only">Supplier prices for each product</caption>
          <thead>
            <tr className={table.headRow}>
              <th scope="col" className={table.th}>
                Product
              </th>
              {asked.map((s) => (
                <th
                  key={s.supplierId}
                  scope="col"
                  className={cn(table.th, "tracking-normal normal-case")}
                >
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {e.productRows.map((p) => (
              <tr key={p.id} className={table.row}>
                <th scope="row" className={cn(table.td, "text-left font-semibold text-ink")}>
                  {p.name}
                </th>
                {asked.map((s) => {
                  const q = quoteOf(s.supplierId, p.id);
                  if (!q)
                    return (
                      <td key={s.supplierId} className={cn(table.td, "text-crm-muted")}>
                        –
                      </td>
                    );
                  const isBest = best.get(p.id) === q.id;
                  return (
                    <td
                      key={s.supplierId}
                      className={cn(
                        table.td,
                        q.selected && "bg-crm-green-soft/70",
                        q.status !== "quoted" && "text-crm-muted",
                      )}
                    >
                      <span className={cn(q.status === "quoted" && "font-semibold text-ink")}>
                        {quoteText(q)}
                      </span>
                      {q.status === "quoted" &&
                        (q.moqKg !== undefined || q.leadDays !== undefined) && (
                          <span className="block text-xs text-crm-muted">
                            {[
                              q.moqKg !== undefined && `MOQ ${q.moqKg} kg`,
                              q.leadDays !== undefined && `${q.leadDays} d`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      <span className="mt-1 flex flex-wrap gap-1">
                        {isBest && (
                          <Chip tone="green" className="text-[11px]">
                            Best
                          </Chip>
                        )}
                        {q.selected && (
                          <Chip tone="teal" className="text-[11px]">
                            Chosen
                          </Chip>
                        )}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3 px-[18px] py-4">
        <p className="max-w-prose text-[13px] text-crm-body">
          {plan.length > 0 ? (
            <>
              <b className="font-semibold">Fewest suppliers:</b>{" "}
              {plan
                .map((step) => `${nameOf(step.supplierId)} (${step.productIds.length})`)
                .join(" + ")}
            </>
          ) : (
            "No prices yet. Record them from each supplier's reply."
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {bestIds.length > 0 && (
            <CrmForm
              action={selectQuoteAction}
              submitLabel="Use the best prices"
              small
              tone="outline"
              inline
            >
              <input type="hidden" name="reference" value={e.reference} />
              {bestIds.map((id) => (
                <input key={id} type="hidden" name="quoteId" value={id} />
              ))}
            </CrmForm>
          )}
          {selectedIds.length > 0 && (
            <CrmForm
              action={selectQuoteAction}
              submitLabel="Clear choices"
              small
              tone="outline"
              inline
            >
              <input type="hidden" name="reference" value={e.reference} />
              <input type="hidden" name="selected" value="no" />
              {selectedIds.map((id) => (
                <input key={id} type="hidden" name="quoteId" value={id} />
              ))}
            </CrmForm>
          )}
        </div>
      </div>
    </div>
  );
}

export function SuppliersPanel({
  enquiry: e,
  sourcing,
  others,
  recent,
  activeSupplier,
  detail,
}: {
  enquiry: EnquiryDetail;
  sourcing: Sourcing;
  /** Active suppliers not yet on this enquiry, for adding by hand. */
  others: { id: string; name: string }[];
  recent: RecentPrice[];
  activeSupplier?: string;
  detail?: React.ReactNode;
}) {
  const open = openStages.includes(e.stage);
  const { matched, suggestions } = splitSuppliers(sourcing);
  const sendable = matched.filter(
    (s) => (s.status === "matched" || s.status === "failed") && s.emails.length > 0,
  );
  const quotesOf = (id: string) => sourcing.quotes.filter((q) => q.supplierId === id);
  const asked = matched.filter((s) => s.status !== "matched").length;
  const replied = matched.filter((s) => s.status === "replied").length;
  const productName = (id: string) => e.productRows.find((p) => p.id === id)?.name ?? "";

  const list = (
    <ul aria-label="Matched suppliers">
      {matched.map((s) => (
        <SupplierRow
          key={s.supplierId}
          s={s}
          enquiry={e}
          quotes={quotesOf(s.supplierId)}
          products={e.productRows.length}
          canSend={open && sendable.includes(s)}
          active={activeSupplier === s.supplierId}
        />
      ))}
    </ul>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card aria-labelledby="suppliers-heading">
        <CardHeader
          id="suppliers-heading"
          title={`Suppliers (${matched.length})`}
          action={
            open && (
              <ActionButton
                action={findSuppliersAction}
                fields={{ reference: e.reference }}
                pendingLabel="Finding…"
                className={cn(btn.base, btn.quiet, btn.small)}
              >
                Find suppliers again
              </ActionButton>
            )
          }
        />
        <p className="-mt-2 px-[18px] pb-3 text-[13px] text-crm-muted">
          {asked ? `${asked} asked · ${replied} replied.` : "Nobody asked yet."} Suppliers never see
          the buyer&apos;s name.
        </p>

        {recent.length > 0 && asked === 0 && (
          <div className="mx-[18px] mb-3 rounded-[10px] border border-crm-line bg-crm-head px-3 py-2 text-[13px] text-crm-body">
            <b className="font-semibold text-crm-navy">Recent prices</b>
            <ul className="mt-1">
              {recent.map((r) => (
                <li key={r.productId}>
                  {productName(r.productId)}: {formatMoney(r.price, r.currency, r.priceUnit)} from{" "}
                  {r.supplierName} · {shortDate(r.date.toISOString().slice(0, 10))}
                </li>
              ))}
            </ul>
          </div>
        )}

        {matched.length === 0 ? (
          <p className="border-t border-crm-row px-[18px] py-4 text-sm text-crm-muted">
            No supplier lists these products yet. Add one below, or add the ingredient to a
            supplier&apos;s list.
          </p>
        ) : open && sendable.length > 0 ? (
          <CrmForm
            action={sendRfqsAction}
            submitLabel="Send request for quotation"
            pendingLabel="Sending…"
            className="pb-4 [&>div:last-of-type]:px-[18px] [&>p]:mx-[18px]"
            actions={
              <button
                type="submit"
                name="intent"
                value="test"
                className={cn(btn.base, btn.outline)}
              >
                Send me a test
              </button>
            }
          >
            <input type="hidden" name="reference" value={e.reference} />
            {list}
            <p className="border-t border-crm-row px-[18px] pt-3 text-xs text-crm-muted">
              One email per supplier, listing only the products they carry. A follow-up is set for
              each. The test goes to you, written for the first ticked supplier.
            </p>
          </CrmForm>
        ) : (
          list
        )}

        {open && suggestions.length > 0 && (
          <div className="border-t border-crm-row px-[18px] py-4">
            <h3 className="text-[13px] font-bold text-crm-navy">Same category, not listed</h3>
            <p className="text-xs text-crm-muted">
              These suppliers carry similar ingredients. Add one to ask them too.
            </p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {suggestions.map((s) => (
                <li
                  key={s.supplierId}
                  className="flex flex-wrap items-center justify-between gap-2 text-[13px]"
                >
                  <span>
                    <b className="font-semibold text-ink">{s.name}</b>
                    <span className="text-crm-muted">
                      {" "}
                      · {[s.city, s.state].filter(Boolean).join(", ")}
                    </span>
                  </span>
                  <ActionButton
                    action={addSupplierAction}
                    fields={{ reference: e.reference, supplierId: s.supplierId }}
                    pendingLabel="Adding…"
                    className={cn(btn.base, btn.outline, btn.small)}
                  >
                    Add
                  </ActionButton>
                </li>
              ))}
            </ul>
          </div>
        )}

        {open && others.length > 0 && (
          <div className="border-t border-crm-row px-[18px] py-4">
            <CrmForm action={addSupplierAction} submitLabel="Add" small inline tone="outline">
              <input type="hidden" name="reference" value={e.reference} />
              <label className="min-w-48 flex-1">
                <span className={field.label}>Add a supplier by hand</span>
                <select name="supplierId" defaultValue="" className={cn(field.input, "h-9")}>
                  <option value="" disabled>
                    Choose a supplier…
                  </option>
                  {others.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            </CrmForm>
          </div>
        )}

        <Grid enquiry={e} sourcing={sourcing} suppliers={matched} />
      </Card>
      {detail}
    </div>
  );
}
