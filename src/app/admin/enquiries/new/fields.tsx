"use client";

import { useState } from "react";
import { btn, field } from "@/components/crm/ui";
import { quantityUnits } from "@/lib/crm/values";
import { cn } from "@/lib/utils";

/** The referrer fields, shown only for a reference enquiry. */
export function TypeFields() {
  const [type, setType] = useState<"fresh" | "reference">("fresh");
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className={field.label}>Type</legend>
      <div className="flex flex-wrap gap-4 text-sm">
        {(
          [
            ["fresh", "Fresh enquiry", "came to us directly"],
            ["reference", "Reference enquiry", "passed on by another business"],
          ] as const
        ).map(([value, label, hint]) => (
          <label key={value} className="inline-flex items-center gap-2">
            <input
              type="radio"
              name="type"
              value={value}
              checked={type === value}
              onChange={() => setType(value)}
              className="size-4"
            />
            <span>
              <b className="font-semibold text-ink">{label}</b>{" "}
              <span className="text-crm-muted">· {hint}</span>
            </span>
          </label>
        ))}
      </div>
      {type === "reference" && (
        <div className="grid gap-3 rounded-[10px] border border-crm-amber-edge/40 bg-crm-amber-soft/50 p-3 sm:grid-cols-2">
          <label>
            <span className={field.label}>Referred by (business)</span>
            <input name="referrerBusiness" required className={field.input} />
          </label>
          <label>
            <span className={field.label}>Their email</span>
            <input name="referrerEmail" type="email" className={field.input} />
          </label>
          <label className="flex items-center gap-2 text-[13px] text-crm-body sm:col-span-2">
            <input
              type="checkbox"
              name="thankReferrer"
              value="yes"
              defaultChecked
              className="size-4"
            />
            Remind me to thank them if the order is won (a draft, never sent automatically)
          </label>
        </div>
      )}
    </fieldset>
  );
}

/** Product rows: starts with one, up to 20. */
export function ProductRows() {
  const [rows, setRows] = useState([0]);
  return (
    <fieldset>
      <legend className={field.label}>Products</legend>
      <ul className="flex flex-col gap-2">
        {rows.map((id, i) => (
          <li key={id} className="grid gap-2 sm:grid-cols-[2fr_1fr_0.8fr_1.4fr_auto] sm:items-end">
            <label>
              <span className={cn(field.label, i > 0 && "sm:sr-only")}>Product {i + 1}</span>
              <input
                name="productName"
                required={i === 0}
                className={field.input}
                placeholder="e.g. Niacinamide"
              />
            </label>
            <label>
              <span className={cn(field.label, i > 0 && "sm:sr-only")}>Quantity</span>
              <input name="productQuantity" inputMode="decimal" className={field.input} />
            </label>
            <label>
              <span className={cn(field.label, i > 0 && "sm:sr-only")}>Unit</span>
              <select name="productUnit" defaultValue="kg" className={field.input}>
                {quantityUnits.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={cn(field.label, i > 0 && "sm:sr-only")}>Grade</span>
              <input name="productGrade" className={field.input} placeholder="e.g. USP, cosmetic" />
            </label>
            {rows.length > 1 ? (
              <button
                type="button"
                onClick={() => setRows(rows.filter((r) => r !== id))}
                className={cn(btn.base, btn.quiet)}
                aria-label={`Remove product ${i + 1}`}
              >
                Remove
              </button>
            ) : (
              <span className="hidden sm:block sm:w-[86px]" />
            )}
          </li>
        ))}
      </ul>
      {rows.length < 20 && (
        <button
          type="button"
          onClick={() => setRows([...rows, Math.max(...rows) + 1])}
          className={cn(btn.base, btn.outline, btn.small, "mt-2")}
        >
          + Add another product
        </button>
      )}
    </fieldset>
  );
}
