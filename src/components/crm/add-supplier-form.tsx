"use client";

import Link from "next/link";
import { useActionState, useCallback, useState } from "react";
import { createSupplierWithIngredientsAction } from "@/app/admin/suppliers/actions";
import { cn } from "@/lib/utils";
import { IngredientCollector } from "./ingredient-collector";
import { MatchDialog, useMatchedSubmit, type MatchState } from "./match-dialog";
import { btn, field } from "./ui";

const kinds = [
  { id: "distributor", label: "Supplier / distributor" },
  { id: "manufacturer", label: "Manufacturer" },
  { id: "both", label: "Both" },
];

/** Add supplier or manufacturer: details on the left, the ingredients they offer on the right. */
export function AddSupplierForm({ names }: { names: string[] }) {
  const [state, action, pending] = useActionState(
    createSupplierWithIngredientsAction,
    {} as MatchState,
  );
  const match = useMatchedSubmit(action);
  const [kind, setKind] = useState("distributor");
  const [count, setCount] = useState(0);
  const onCount = useCallback((n: number) => setCount(n), []);
  return (
    <form
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        match.submit(new FormData(e.currentTarget));
      }}
      className="flex flex-col gap-4"
    >
      <div className="grid items-start gap-4 crm:grid-cols-[minmax(0,410px)_minmax(0,1fr)]">
        <section
          aria-labelledby="details-heading"
          className="rounded-[14px] border border-crm-line bg-canvas p-4"
        >
          <h2
            id="details-heading"
            className="mb-3 font-display text-[15px] font-bold text-crm-navy"
          >
            Details
          </h2>
          <fieldset className="mb-3">
            <legend className="sr-only">Type</legend>
            <div className="flex flex-wrap gap-2">
              {kinds.map((k) => (
                <label
                  key={k.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-2 text-[13px] font-semibold",
                    kind === k.id
                      ? "border-primary bg-crm-blue-soft text-crm-navy ring-1 ring-primary"
                      : "border-crm-line text-crm-body hover:bg-crm-hover",
                  )}
                >
                  <input
                    type="radio"
                    name="kind"
                    value={k.id}
                    checked={kind === k.id}
                    onChange={() => setKind(k.id)}
                    className="size-3.5 accent-primary"
                  />
                  {k.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className={field.label}>Company name</span>
              <input name="name" required maxLength={200} className={field.input} />
            </label>
            <label>
              <span className={field.label}>Contact person</span>
              <input name="contactName" maxLength={200} className={field.input} />
            </label>
            <label>
              <span className={field.label}>Email</span>
              <input name="email" type="email" maxLength={200} className={field.input} />
            </label>
            <label>
              <span className={field.label}>Phone</span>
              <input name="phone" type="tel" maxLength={100} className={field.input} />
            </label>
            <label>
              <span className={field.label}>Website</span>
              <input name="website" maxLength={200} className={field.input} />
            </label>
            <label>
              <span className={field.label}>City</span>
              <input name="city" maxLength={100} className={field.input} />
            </label>
            <label>
              <span className={field.label}>GSTIN</span>
              <input name="gstin" maxLength={20} className={cn(field.input, "uppercase")} />
            </label>
          </div>
        </section>
        <section
          aria-labelledby="ingredients-heading"
          className="min-w-0 rounded-[14px] border border-crm-line bg-canvas p-4"
        >
          <h2
            id="ingredients-heading"
            className="mb-3 font-display text-[15px] font-bold text-crm-navy"
          >
            Ingredients they offer
          </h2>
          <IngredientCollector names={names} onCountChange={onCount} />
        </section>
      </div>
      {match.isOpen(state) && (
        <MatchDialog
          matches={state.matches!}
          noun="supplier"
          addLabel="Add to this supplier"
          onAdd={(id) => match.choose(id, state)}
          onNew={() => match.choose("new", state)}
          onCancel={() => match.dismiss(state)}
        />
      )}
      {state.message && !state.ok && (
        <p
          role="alert"
          className="rounded-[10px] bg-crm-red-soft px-3 py-2 text-[13px] text-crm-red"
        >
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Link href="/admin/suppliers" className={cn(btn.base, btn.outline, "text-ink")}>
          Cancel
        </Link>
        <button type="submit" disabled={pending} className={cn(btn.base, btn.primary)}>
          {pending
            ? "Saving…"
            : `Save supplier${count ? ` · ${count} ${count === 1 ? "ingredient" : "ingredients"}` : ""}`}
        </button>
      </div>
    </form>
  );
}
