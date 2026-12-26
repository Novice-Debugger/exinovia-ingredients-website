import { Check, Mail, Phone } from "lucide-react";
import {
  addEntryAction,
  addProductAction,
  buyerFollowUpAction,
  buyerStepAction,
  updateCustomerAction,
  updateProductAction,
  updateRequirementAction,
} from "@/app/admin/enquiries/actions";
import { ActionButton, CrmForm } from "@/components/crm/crm-form";
import { Timeline } from "@/components/crm/timeline";
import { btn, Card, CardHeader, Chip, field, FollowUpText, table } from "@/components/crm/ui";
import type { CrmEvent, EnquiryDetail } from "@/lib/crm/enquiries";
import { addDays, todayIso } from "@/lib/crm/dates";
import { quantityText } from "@/lib/crm/rfq-email";
import { buyerSteps, openStages, quantityUnits } from "@/lib/crm/values";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const summary =
  "cursor-pointer list-none text-[13px] font-semibold text-primary hover:underline [&::-webkit-details-marker]:hidden";

export function customerName(e: EnquiryDetail) {
  return e.customer.organisation || e.customer.name || "the buyer";
}

function Contact({ enquiry: e }: { enquiry: EnquiryDetail }) {
  const c = e.customer;
  return (
    <div className="px-[18px] pb-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-[15px] font-bold break-words text-crm-navy">
            {c.organisation || c.name || "No name given"}
          </p>
          {c.organisation && c.name && <p className="text-[13px] text-crm-body">{c.name}</p>}
          <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
            {c.email && (
              <a
                href={`mailto:${c.email}`}
                className="inline-flex items-center gap-1 break-all text-primary hover:underline"
              >
                <Mail aria-hidden="true" className="size-3.5" /> {c.email}
              </a>
            )}
            {c.phone && (
              <a
                href={`tel:${c.phone.replace(/\s/g, "")}`}
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                <Phone aria-hidden="true" className="size-3.5" /> {c.phone}
              </a>
            )}
          </p>
        </div>
      </div>
      {e.type === "reference" && e.referrer && (
        <p className="mt-3 rounded-[10px] border border-crm-amber-edge/40 bg-crm-amber-soft/60 px-3 py-2 text-[13px] text-crm-body">
          <b className="font-semibold text-crm-amber">Referred by {e.referrer.business}</b>
          {e.referrer.email ? ` · ${e.referrer.email}` : ""} ·{" "}
          {e.thankReferrer ? "thank-you draft and reminder when the order is won" : "no thank-you"}
        </p>
      )}
      <details className="mt-3">
        <summary className={summary}>Edit customer details</summary>
        <CrmForm action={updateCustomerAction} submitLabel="Save customer" small className="mt-3">
          <input type="hidden" name="reference" value={e.reference} />
          <input type="hidden" name="type" value={e.type} />
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["name", "Contact name", c.name],
                ["organisation", "Company", c.organisation],
                ["email", "Email", c.email],
                ["phone", "Phone", c.phone],
              ] as const
            ).map(([name, label, value]) => (
              <label key={name}>
                <span className={field.label}>{label}</span>
                <input
                  name={name}
                  defaultValue={value}
                  className={field.input}
                  type={name === "email" ? "email" : "text"}
                />
              </label>
            ))}
            {e.type === "reference" && (
              <>
                <label>
                  <span className={field.label}>Referred by (business)</span>
                  <input
                    name="referrerBusiness"
                    defaultValue={e.referrer?.business}
                    className={field.input}
                  />
                </label>
                <label>
                  <span className={field.label}>Their email</span>
                  <input
                    name="referrerEmail"
                    type="email"
                    defaultValue={e.referrer?.email}
                    className={field.input}
                  />
                </label>
                <label className="flex items-center gap-2 text-[13px] text-crm-body sm:col-span-2">
                  <input
                    type="checkbox"
                    name="thankReferrer"
                    value="yes"
                    defaultChecked={e.thankReferrer}
                    className="size-4"
                  />
                  Remind me to thank them when the order is won (a draft, never sent automatically)
                </label>
              </>
            )}
          </div>
        </CrmForm>
      </details>
    </div>
  );
}

function ProductForm({
  enquiry,
  product,
}: {
  enquiry: EnquiryDetail;
  product?: EnquiryDetail["productRows"][number];
}) {
  return (
    <CrmForm
      action={product ? updateProductAction : addProductAction}
      submitLabel={product ? "Save" : "Add product"}
      small
      resetOnSuccess={!product}
      className="mt-2"
      actions={
        product && (
          <button
            type="submit"
            name="intent"
            value="remove"
            className={cn(btn.base, btn.danger, btn.small)}
          >
            Remove
          </button>
        )
      }
    >
      <input type="hidden" name="reference" value={enquiry.reference} />
      {product && <input type="hidden" name="productId" value={product.id} />}
      <div className="grid gap-2 sm:grid-cols-[2fr_1fr_0.8fr_1.2fr_1.2fr]">
        {product ? (
          <input type="hidden" name="name" value={product.name} />
        ) : (
          <label>
            <span className={field.label}>Product</span>
            <input name="name" required className={field.input} placeholder="e.g. Niacinamide" />
          </label>
        )}
        <label className={product ? "sm:col-span-2" : undefined}>
          <span className={field.label}>Quantity</span>
          <input
            name="quantity"
            inputMode="decimal"
            defaultValue={product?.quantity ?? ""}
            className={field.input}
          />
        </label>
        <label>
          <span className={field.label}>Unit</span>
          <select name="unit" defaultValue={product?.unit ?? "kg"} className={field.input}>
            {quantityUnits.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <label>
          <span className={field.label}>Grade</span>
          <input
            name="grade"
            defaultValue={product?.grade}
            className={field.input}
            placeholder="e.g. USP"
          />
        </label>
        <label>
          <span className={field.label}>Packing</span>
          <input
            name="packing"
            defaultValue={product?.packing}
            className={field.input}
            placeholder="e.g. 25 kg drum"
          />
        </label>
      </div>
    </CrmForm>
  );
}

function Products({ enquiry: e }: { enquiry: EnquiryDetail }) {
  const open = openStages.includes(e.stage);
  return (
    <div className="border-t border-crm-row">
      <CardHeader title={`Products (${e.productRows.length})`} className="pb-2" />
      {e.productRows.length === 0 ? (
        <p className="px-[18px] pb-3 text-sm text-crm-muted">
          No products yet. Add what the buyer asked for.
        </p>
      ) : (
        <div className={table.wrap}>
          <table className={table.table}>
            <thead>
              <tr className={table.headRow}>
                <th className={table.th}>Product</th>
                <th className={table.th}>Qty</th>
                <th className={table.th}>Grade · packing</th>
              </tr>
            </thead>
            <tbody>
              {e.productRows.map((p) => (
                <tr key={p.id} className={table.row}>
                  <td className={table.td}>
                    <b className="font-semibold text-ink">{p.name}</b>
                    {p.cas && (
                      <span className="block font-mono text-xs text-crm-muted">CAS {p.cas}</span>
                    )}
                    {p.outcome !== "open" && (
                      <Chip tone={p.outcome === "won" ? "green" : "grey"} className="mt-1">
                        {p.outcome === "won"
                          ? "Ordered"
                          : `Not ordered${p.lostReason ? ` · ${p.lostReason}` : ""}`}
                      </Chip>
                    )}
                    {open && (
                      <details className="mt-1">
                        <summary className={summary}>Edit</summary>
                        <ProductForm enquiry={e} product={p} />
                      </details>
                    )}
                  </td>
                  <td className={cn(table.td, "whitespace-nowrap")}>
                    {quantityText(p.quantity, p.unit) || "to be confirmed"}
                  </td>
                  <td className={table.td}>
                    {[p.grade, p.packing].filter(Boolean).join(" · ") || (
                      <span className="text-crm-muted">to be confirmed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && (
        <details className="px-[18px] pt-1 pb-4">
          <summary className={summary}>+ Add a product</summary>
          <ProductForm enquiry={e} />
        </details>
      )}
    </div>
  );
}

function Requirement({ enquiry: e }: { enquiry: EnquiryDetail }) {
  const priced = e.productRows.length > 0 && e.productRows.every((p) => p.quantity !== undefined);
  const checks = [
    { label: "Product and quantity", ok: priced },
    { label: "Grade", ok: e.productRows.length > 0 && e.productRows.every((p) => p.grade) },
    { label: "Delivery location", ok: Boolean(e.deliverTo) },
    { label: "Needed by", ok: Boolean(e.neededBy) },
  ];
  return (
    <div className="border-t border-crm-row px-[18px] py-4">
      <h3 className="text-[13px] font-bold text-crm-navy">Requirement checklist</h3>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {checks.map((c) => (
          <li key={c.label}>
            <Chip tone={c.ok ? "green" : "amber"}>
              {c.ok ? <Check aria-hidden="true" className="size-3" strokeWidth={3} /> : null}
              {c.label}
              <span className="sr-only">{c.ok ? " (done)" : " (missing)"}</span>
            </Chip>
          </li>
        ))}
      </ul>
      <CrmForm
        action={updateRequirementAction}
        submitLabel="Save"
        small
        inline
        tone="outline"
        className="mt-3"
      >
        <input type="hidden" name="reference" value={e.reference} />
        <label className="min-w-40 flex-1">
          <span className={field.label}>Deliver to</span>
          <input
            name="deliverTo"
            defaultValue={e.deliverTo}
            className={cn(field.input, "h-9")}
            placeholder="City, state"
          />
        </label>
        <label className="min-w-32 flex-1">
          <span className={field.label}>Needed by</span>
          <input
            name="neededBy"
            defaultValue={e.neededBy}
            className={cn(field.input, "h-9")}
            placeholder="e.g. within 2 weeks"
          />
        </label>
      </CrmForm>
    </div>
  );
}

function BuyerTrack({ enquiry: e }: { enquiry: EnquiryDetail }) {
  return (
    <div className="border-t border-crm-row px-[18px] py-4">
      <h3 className="text-[13px] font-bold text-crm-navy">Buyer track</h3>
      <p className="text-xs text-crm-muted">
        Tick each step as it happens. Ticking “Quote sent” sets a follow-up.
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {buyerSteps.map((s) => {
          const on = e.buyerSteps.includes(s.id);
          return (
            <ActionButton
              key={s.id}
              action={buyerStepAction}
              fields={{ reference: e.reference, step: s.id, on: on ? "no" : "yes" }}
              ariaPressed={on}
              className={cn(
                "inline-flex min-h-8 items-center gap-1 rounded-full border px-3 text-[12.5px] font-semibold transition-colors",
                on
                  ? "border-crm-navy bg-crm-navy text-white"
                  : "border-crm-line bg-canvas text-crm-body hover:border-primary hover:text-primary",
              )}
            >
              {on && <Check aria-hidden="true" className="size-3" strokeWidth={3} />}
              {s.label}
            </ActionButton>
          );
        })}
      </div>
    </div>
  );
}

function BuyerFollowUp({ enquiry: e, days }: { enquiry: EnquiryDetail; days: number }) {
  const today = todayIso();
  return (
    <div className="border-t border-crm-row px-[18px] py-4">
      <h3 className="text-[13px] font-bold text-crm-navy">Buyer follow-up</h3>
      {e.buyerFollowUpOn ? (
        <p className="mt-1 text-[13px] text-crm-body">
          <FollowUpText on={e.buyerFollowUpOn} />
          {e.buyerFollowUpReason ? ` · ${e.buyerFollowUpReason}` : ""}
        </p>
      ) : (
        <p className="mt-1 text-[13px] text-crm-muted">
          None set. It clears when the buyer replies.
        </p>
      )}
      <CrmForm
        action={buyerFollowUpAction}
        submitLabel={e.buyerFollowUpOn ? "Move" : "Set"}
        small
        inline
        tone="outline"
        className="mt-2"
        actions={
          e.buyerFollowUpOn && (
            <button
              type="submit"
              name="intent"
              value="clear"
              className={cn(btn.base, btn.quiet, btn.small)}
            >
              Clear
            </button>
          )
        }
      >
        <input type="hidden" name="reference" value={e.reference} />
        <label>
          <span className={field.label}>Date</span>
          <input
            type="date"
            name="on"
            min={today}
            defaultValue={e.buyerFollowUpOn ?? addDays(today, days)}
            className={cn(field.input, "h-9 w-40")}
          />
        </label>
        <label className="min-w-40 flex-1">
          <span className={field.label}>Reason</span>
          <input
            name="reason"
            defaultValue={e.buyerFollowUpReason}
            className={cn(field.input, "h-9")}
            placeholder="e.g. Confirm the grade"
          />
        </label>
      </CrmForm>
    </div>
  );
}

export function Composer({
  reference,
  supplierId,
  label,
}: {
  reference: string;
  supplierId?: string;
  label: string;
}) {
  return (
    <CrmForm
      action={addEntryAction}
      submitLabel="Add note"
      small
      resetOnSuccess
      actions={
        <button
          type="submit"
          name="type"
          value="call"
          className={cn(btn.base, btn.outline, btn.small)}
        >
          Log a call
        </button>
      }
    >
      <input type="hidden" name="reference" value={reference} />
      {supplierId && <input type="hidden" name="supplierId" value={supplierId} />}
      <label>
        <span className="sr-only">{label}</span>
        <textarea
          name="text"
          rows={3}
          maxLength={4000}
          className={field.textarea}
          placeholder={label}
        />
      </label>
    </CrmForm>
  );
}

export function initialMessage(e: EnquiryDetail) {
  const body = [e.message, e.pasted].filter(Boolean).join("\n\n");
  return {
    tag: e.source === "website" ? "Website form" : "Enquiry",
    title: `Enquiry from ${customerName(e)}`,
    body: body || undefined,
    at: e.createdAt,
  };
}

export function BuyerPanel({
  enquiry: e,
  events,
  supplierName,
  buyerFollowUpDays,
  quotation,
  mail,
  banner,
}: {
  enquiry: EnquiryDetail;
  events: CrmEvent[];
  supplierName: (id?: string) => string;
  buyerFollowUpDays: number;
  /** The quotation block, emails sent and received, and a banner (the thank-you draft). */
  quotation?: ReactNode;
  mail?: ReactNode;
  banner?: ReactNode;
}) {
  const open = openStages.includes(e.stage);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {banner}
      <Card aria-labelledby="buyer-heading">
        <CardHeader id="buyer-heading" title="Buyer" className="pb-2" />
        <Contact enquiry={e} />
        <Products enquiry={e} />
        {open && <Requirement enquiry={e} />}
        <BuyerTrack enquiry={e} />
        {open && <BuyerFollowUp enquiry={e} days={buyerFollowUpDays} />}
        {quotation}
      </Card>
      <Card aria-labelledby="buyer-conversation">
        <CardHeader id="buyer-conversation" title="Buyer conversation" className="pb-2" />
        <div className="flex flex-col gap-4 px-[18px] pb-[18px]">
          <div id="note" className="scroll-mt-24">
            <Composer
              reference={e.reference}
              label="Write a note about the buyer, or what was said on a call"
            />
          </div>
          {mail}
          <Timeline
            events={events.filter((ev) => ev.side !== "supplier")}
            names={{ customer: customerName(e), supplier: supplierName }}
            initial={initialMessage(e)}
          />
        </div>
      </Card>
    </div>
  );
}
