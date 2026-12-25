import Link from "next/link";
import { outcomeAction } from "@/app/admin/enquiries/actions";
import { CrmForm } from "@/components/crm/crm-form";
import { btn, field } from "@/components/crm/ui";
import type { EnquiryDetail } from "@/lib/crm/enquiries";
import { quantityText } from "@/lib/crm/rfq-email";
import { lostReasons } from "@/lib/crm/values";
import { cn } from "@/lib/utils";

/** Shown once a purchase order arrives: which products were ordered, and the order value. */
export function OutcomeBanner({ enquiry: e, fromPo }: { enquiry: EnquiryDetail; fromPo: boolean }) {
  return (
    <section
      aria-labelledby="outcome-heading"
      className="rounded-[14px] border border-crm-green-edge/50 bg-crm-green-soft/60 p-[18px]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="outcome-heading" className="font-display text-base font-bold text-crm-navy">
            {fromPo
              ? "Purchase order received: confirm what was ordered"
              : "Record the buyer's order"}
          </h2>
          <p className="mt-0.5 text-[13px] text-crm-body">
            Mark each product ordered or not. The enquiry is won if any product is ordered.
          </p>
        </div>
        {!fromPo && (
          <Link
            href={`/admin/enquiries/${e.reference}`}
            className={cn(btn.base, btn.quiet, btn.small)}
          >
            Cancel
          </Link>
        )}
      </div>
      <CrmForm
        action={outcomeAction}
        submitLabel="Confirm the order"
        className="mt-3"
        actions={
          fromPo && (
            <button type="submit" name="intent" value="not-po" className={cn(btn.base, btn.quiet)}>
              It was not a purchase order
            </button>
          )
        }
      >
        <input type="hidden" name="reference" value={e.reference} />
        <ul className="flex flex-col gap-2">
          {e.productRows
            .filter((p) => p.outcome === "open")
            .map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[10px] bg-canvas px-3 py-2.5"
              >
                <input type="hidden" name="productId" value={p.id} />
                <span className="min-w-40 flex-1 text-[13.5px]">
                  <b className="font-semibold text-ink">{p.name}</b>
                  {p.quantity !== undefined && (
                    <span className="text-crm-muted"> · {quantityText(p.quantity, p.unit)}</span>
                  )}
                </span>
                <fieldset className="flex gap-3 text-[13px]">
                  <legend className="sr-only">Was {p.name} ordered?</legend>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="radio"
                      name={`outcome-${p.id}`}
                      value="won"
                      defaultChecked
                      className="size-4"
                    />{" "}
                    Ordered
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input type="radio" name={`outcome-${p.id}`} value="lost" className="size-4" />{" "}
                    Not ordered
                  </label>
                </fieldset>
                <label>
                  <span className="sr-only">If not ordered, why ({p.name})</span>
                  <select
                    name={`reason-${p.id}`}
                    defaultValue=""
                    className={cn(field.input, "h-9 w-44")}
                  >
                    <option value="">If not, why…</option>
                    {lostReasons.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
              </li>
            ))}
        </ul>
        <label className="mt-3 block max-w-60">
          <span className={field.label}>Order value (₹, optional)</span>
          <input
            name="orderValue"
            inputMode="decimal"
            className={field.input}
            placeholder="e.g. 185000"
          />
        </label>
      </CrmForm>
    </section>
  );
}
