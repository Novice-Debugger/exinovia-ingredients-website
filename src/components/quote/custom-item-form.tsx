"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { controlStyles } from "@/components/ui/form-controls";
import { quoteConfig } from "@/config/quote";
import { validateQuantity } from "@/lib/quote/units";
import { QuantityInput } from "./quantity-input";
import { quoteList } from "./quote-store";

/**
 * Lets customers request ingredients that aren't in the catalog.
 * Rendered inside the quote <form>, so it must not be a <form> itself (nested forms are invalid
 * HTML and the inner button would submit the quote). Enter in the name field adds the item.
 */
export function CustomItemForm({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState({
    quantity: quoteConfig.defaultQuantity,
    unit: quoteConfig.defaultUnit,
  });
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        <Plus className="size-4" aria-hidden="true" /> Ingredient not listed? Add a custom sourcing
        requirement
      </button>
    );
  }

  function add() {
    const trimmed = name.trim();
    const problem = !trimmed
      ? "Enter the ingredient name"
      : validateQuantity(amount.quantity, amount.unit);
    setError(problem);
    if (problem) return;
    quoteList.add({ name: trimmed, quantity: amount.quantity, unit: amount.unit });
    setName("");
  }

  return (
    <div
      role="group"
      aria-labelledby={`${id}-title`}
      className="rounded-card border border-dashed border-line-strong bg-surface p-4 sm:p-5"
    >
      <p id={`${id}-title`} className="text-sm font-semibold text-ink">
        Add a custom sourcing requirement
      </p>
      <p className="mt-0.5 text-xs text-ink-muted">
        Include the INCI name, grade or specification if known.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <label htmlFor={`${id}-name`} className="mb-1 block text-xs font-medium text-ink-muted">
            Ingredient name
          </label>
          <input
            id={`${id}-name`}
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder="e.g. Bakuchiol, Ceramide NP"
            className={controlStyles(!!error && !name.trim(), "h-10 w-full")}
          />
        </div>
        <div>
          <label htmlFor={`${id}-qty`} className="mb-1 block text-xs font-medium text-ink-muted">
            Quantity
          </label>
          <QuantityInput
            id={`${id}-qty`}
            quantity={amount.quantity}
            unit={amount.unit}
            onChange={setAmount}
          />
        </div>
        <Button variant="secondary" size="sm" className="h-10" onClick={add}>
          <Plus className="size-4" aria-hidden="true" /> Add
        </Button>
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
