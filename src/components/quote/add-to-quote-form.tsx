"use client";

import { ArrowRight, Check, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { controlStyles } from "@/components/ui/form-controls";
import { quoteConfig } from "@/config/quote";
import { formatQuantity, validateQuantity } from "@/lib/quote/units";
import type { QuoteProductSummary } from "./product-summary";
import { quoteList, useQuoteList } from "./quote-store";

const labelClass = "text-ink mb-1.5 block text-sm font-medium";

/** Product-page panel: specify grade, quantity and packaging, then add to the requirements list. */
export function AddToQuoteForm({ product }: { product: QuoteProductSummary }) {
  const id = useId();
  const { count } = useQuoteList();
  const [option, setOption] = useState(
    product.optionValues?.length === 1 ? product.optionValues[0] : "",
  );
  const [quantity, setQuantity] = useState(String(quoteConfig.defaultQuantity));
  const [unit, setUnit] = useState(quoteConfig.defaultUnit);
  const [packaging, setPackaging] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const amount = Number(quantity);
    const problem = validateQuantity(amount, unit);
    setError(problem);
    if (problem) return;
    quoteList.add({
      productSlug: product.slug,
      name: product.name,
      categoryName: product.categoryName,
      optionLabel: product.optionLabel,
      optionValues: product.optionValues,
      option: option || undefined,
      quantity: amount,
      unit,
      packaging: packaging.trim() || undefined,
    });
    setAdded([formatQuantity(amount, unit), option].filter(Boolean).join(" · "));
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {product.optionValues && product.optionValues.length > 0 && (
        <div>
          <label htmlFor={`${id}-option`} className={labelClass}>
            {product.optionLabel ?? "Grade"}
          </label>
          <select
            id={`${id}-option`}
            value={option}
            onChange={(e) => setOption(e.target.value)}
            className={controlStyles(false, "h-11 w-full")}
          >
            <option value="">To be confirmed</option>
            {product.optionValues.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor={`${id}-qty`} className={labelClass}>
          Required quantity
        </label>
        <div className="flex">
          <input
            id={`${id}-qty`}
            type="number"
            inputMode="decimal"
            min={0}
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              setAdded(null);
            }}
            aria-invalid={!!error || undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className={controlStyles(!!error, "h-11 min-w-0 flex-1 rounded-r-none tabular-nums")}
          />
          <select
            aria-label="Unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className={controlStyles(!!error, "h-11 w-24 rounded-l-none border-l-0")}
          >
            {quoteConfig.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
        {error && (
          <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
            {error}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-packaging`} className={labelClass}>
          Preferred packaging <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <input
          id={`${id}-packaging`}
          value={packaging}
          maxLength={120}
          onChange={(e) => setPackaging(e.target.value)}
          placeholder="e.g. 5 × 1 kg"
          className={controlStyles(false, "h-11 w-full")}
        />
      </div>

      <Button type="submit" size="lg" className="w-full">
        <Plus className="size-5" aria-hidden="true" />
        Add to requirements
      </Button>

      <div aria-live="polite">
        {added && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-sm text-success">
            <span className="flex items-center gap-2">
              <Check className="size-4 shrink-0" aria-hidden="true" />
              Added {added}
            </span>
            <Link
              href="/quote"
              className="inline-flex items-center gap-1 font-semibold whitespace-nowrap underline-offset-2 hover:underline"
            >
              Review ({count}) <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </form>
  );
}
