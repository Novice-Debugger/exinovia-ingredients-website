"use client";

import { useState } from "react";
import { CrmForm } from "@/components/crm/crm-form";
import { btn, field, table } from "@/components/crm/ui";
import {
  formatInr,
  lineAmount,
  marginFromPrice,
  priceFromMargin,
  quotationTotals,
} from "@/lib/crm/quotation-math";
import { cn } from "@/lib/utils";
import { saveDraftAction } from "../actions";

export interface EditorLine {
  key: string;
  id?: string;
  kind: "product" | "charge";
  description: string;
  details: string;
  quantity: string;
  unit: string;
  cost?: number;
  costCurrency: string;
  costUnit: string;
  supplierName?: string;
  marginPct: string;
  price: string;
  gstPct: string;
}

export interface EditorCustomer {
  name: string;
  organisation: string;
  email: string;
  phone: string;
  deliverTo: string;
}

const toNumber = (v: string) => {
  const n = Number(v.replace(/,/g, ""));
  return v.trim() === "" || !Number.isFinite(n) ? undefined : n;
};

/**
 * The draft quotation: internal columns (supplier, cost, margin) beside what the customer sees
 * (price per unit, GST, amount). Changing the margin sets the price and the other way round.
 */
export function QuotationEditor({
  id,
  lines: initial,
  customer,
  validUntil,
  terms,
  notes,
  defaultGst,
}: {
  id: string;
  lines: EditorLine[];
  customer: EditorCustomer;
  validUntil?: string;
  terms: string;
  notes: string;
  defaultGst: number;
}) {
  const [lines, setLines] = useState(initial);
  const set = (key: string, change: Partial<EditorLine>) =>
    setLines((all) =>
      all.map((l) => {
        if (l.key !== key) return l;
        const next = { ...l, ...change };
        const cost = l.costCurrency === "INR" ? l.cost : undefined;
        if (cost && change.marginPct !== undefined) {
          const m = toNumber(change.marginPct);
          if (m !== undefined) next.price = String(priceFromMargin(cost, m));
        }
        if (cost && change.price !== undefined) {
          const p = toNumber(change.price);
          const m = p !== undefined ? marginFromPrice(cost, p) : undefined;
          next.marginPct = m === undefined ? "" : String(m);
        }
        return next;
      }),
    );
  const quoteLines = lines.map((l) => ({
    kind: l.kind,
    description: l.description,
    details: l.details,
    quantity: toNumber(l.quantity),
    unit: l.unit,
    price: toNumber(l.price),
    gstPct: toNumber(l.gstPct) ?? 0,
  }));
  const totals = quotationTotals(quoteLines);
  const payload = JSON.stringify(
    lines.map((l) => ({
      id: l.id,
      kind: l.kind,
      description: l.description,
      details: l.details,
      quantity: l.quantity,
      unit: l.unit,
      marginPct: l.marginPct,
      price: l.price,
      gstPct: l.gstPct,
    })),
  );

  return (
    <CrmForm action={saveDraftAction} submitLabel="Save draft">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="lines" value={payload} />
      <div className={cn(table.wrap, "-mx-[18px]")}>
        <table className={cn(table.table, "min-w-[860px]")}>
          <thead>
            <tr className={table.headRow}>
              <th className={table.th}>Item</th>
              <th className={table.th}>Qty</th>
              <th className={table.th}>Best supplier cost</th>
              <th className={table.th}>Margin %</th>
              <th className={table.th}>Price to customer</th>
              <th className={table.th}>GST %</th>
              <th className={cn(table.th, "text-right")}>Amount</th>
              <th className={table.th}>
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={l.key}>
                <td className={table.td}>
                  <label className="sr-only" htmlFor={`d-${l.key}`}>
                    Item {i + 1}
                  </label>
                  <input
                    id={`d-${l.key}`}
                    value={l.description}
                    onChange={(e) => set(l.key, { description: e.target.value })}
                    className={cn(field.input, "h-9 font-semibold")}
                  />
                  <label className="sr-only" htmlFor={`dt-${l.key}`}>
                    Details for item {i + 1}
                  </label>
                  <input
                    id={`dt-${l.key}`}
                    value={l.details}
                    onChange={(e) => set(l.key, { details: e.target.value })}
                    placeholder="Grade, CAS, COA"
                    className={cn(field.input, "mt-1 h-8 text-xs")}
                  />
                </td>
                <td className={table.td}>
                  <div className="flex gap-1">
                    <input
                      aria-label={`Quantity of item ${i + 1}`}
                      value={l.quantity}
                      inputMode="decimal"
                      onChange={(e) => set(l.key, { quantity: e.target.value })}
                      className={cn(field.input, "h-9 w-20")}
                    />
                    <input
                      aria-label={`Unit of item ${i + 1}`}
                      value={l.unit}
                      onChange={(e) => set(l.key, { unit: e.target.value })}
                      className={cn(field.input, "h-9 w-14")}
                    />
                  </div>
                </td>
                <td className={cn(table.td, "text-[13px]")}>
                  {l.cost !== undefined ? (
                    <>
                      <b className="text-ink">
                        {l.costCurrency === "INR"
                          ? formatInr(l.cost)
                          : `${l.costCurrency} ${l.cost}`}
                        /{l.costUnit}
                      </b>
                      <span className="block text-xs text-crm-muted">
                        {l.supplierName ?? "Supplier"} · internal
                      </span>
                    </>
                  ) : (
                    <span className="text-crm-muted">
                      {l.kind === "charge" ? "–" : "No price yet"}
                    </span>
                  )}
                </td>
                <td className={table.td}>
                  <input
                    aria-label={`Margin of item ${i + 1}`}
                    value={l.marginPct}
                    inputMode="decimal"
                    disabled={l.cost === undefined || l.costCurrency !== "INR"}
                    onChange={(e) => set(l.key, { marginPct: e.target.value })}
                    className={cn(field.input, "h-9 w-20 disabled:bg-crm-head")}
                  />
                </td>
                <td className={table.td}>
                  <input
                    aria-label={`Price per unit of item ${i + 1}`}
                    value={l.price}
                    inputMode="decimal"
                    onChange={(e) => set(l.key, { price: e.target.value })}
                    className={cn(field.input, "h-9 w-28")}
                  />
                </td>
                <td className={table.td}>
                  <input
                    aria-label={`GST of item ${i + 1}`}
                    value={l.gstPct}
                    inputMode="decimal"
                    onChange={(e) => set(l.key, { gstPct: e.target.value })}
                    className={cn(field.input, "h-9 w-16")}
                  />
                </td>
                <td className={cn(table.td, "text-right font-semibold whitespace-nowrap text-ink")}>
                  {formatInr(lineAmount(quoteLines[i]!))}
                </td>
                <td className={table.td}>
                  <button
                    type="button"
                    onClick={() => setLines(lines.filter((x) => x.key !== l.key))}
                    className={cn(btn.base, btn.quiet, btn.small)}
                    aria-label={`Remove item ${i + 1}`}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        onClick={() =>
          setLines([
            ...lines,
            {
              key: `new-${Date.now()}`,
              kind: "charge",
              description: customer.deliverTo
                ? `Freight to ${customer.deliverTo.split(",")[0]}`
                : "Freight",
              details: "",
              quantity: "1",
              unit: "lot",
              costCurrency: "INR",
              costUnit: "lot",
              marginPct: "",
              price: "",
              gstPct: String(defaultGst),
            },
          ])
        }
        className={cn(btn.base, btn.outline, btn.small, "mt-3")}
      >
        + Add a charge (freight, packing)
      </button>

      <dl className="mt-4 ml-auto flex max-w-xs flex-col gap-1 text-sm">
        <div className="flex justify-between">
          <dt className="text-crm-muted">Subtotal</dt>
          <dd className="font-semibold text-ink">{formatInr(totals.subtotal)}</dd>
        </div>
        {totals.byRate
          .filter((r) => r.rate > 0)
          .map((r) => (
            <div key={r.rate} className="flex justify-between">
              <dt className="text-crm-muted">GST {r.rate}%</dt>
              <dd className="font-semibold text-ink">{formatInr(r.gst)}</dd>
            </div>
          ))}
        <div className="flex justify-between border-t border-crm-row pt-1">
          <dt className="font-bold text-ink">Total</dt>
          <dd className="font-display text-lg font-extrabold text-crm-navy">
            {formatInr(totals.total)}
          </dd>
        </div>
      </dl>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <p className="text-[11.5px] font-bold tracking-[0.08em] text-crm-muted uppercase sm:col-span-2">
          Customer (printed on the quotation)
        </p>
        {(
          [
            ["customerName", "Contact name", customer.name],
            ["customerOrganisation", "Company", customer.organisation],
            ["customerEmail", "Email", customer.email],
            ["customerPhone", "Phone", customer.phone],
            ["customerDeliverTo", "Deliver to", customer.deliverTo],
          ] as const
        ).map(([name, label, value]) => (
          <label key={name}>
            <span className={field.label}>{label}</span>
            <input name={name} defaultValue={value} className={field.input} />
          </label>
        ))}
        <label>
          <span className={field.label}>Valid until</span>
          <input name="validUntil" type="date" defaultValue={validUntil} className={field.input} />
        </label>
        <label className="sm:col-span-2">
          <span className={field.label}>Notes for the customer</span>
          <textarea name="notes" rows={2} defaultValue={notes} className={field.textarea} />
        </label>
        <label className="sm:col-span-2">
          <span className={field.label}>Terms</span>
          <textarea name="terms" rows={4} defaultValue={terms} className={field.textarea} />
        </label>
      </div>
    </CrmForm>
  );
}
