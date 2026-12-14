"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { controlStyles } from "@/components/ui/form-controls";
import type { BasketItem } from "@/lib/quote/basket";
import { QuantityInput } from "./quantity-input";
import { quoteList } from "./quote-store";

const labelClass = "text-ink-muted mb-1 block text-xs font-medium";

/** One ingredient in the requirements list: grade, quantity and packaging can be edited in place. */
export function QuoteItemRow({ item, error }: { item: BasketItem; error?: string }) {
  const id = `item-${item.id}`;
  // Local text keeps typing smooth; the store is updated as the customer types.
  const [packaging, setPackaging] = useState(item.packaging ?? "");

  return (
    <li id={id} className="rounded-card border border-line bg-canvas p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {item.productSlug ? (
            <Link
              href={`/products/${item.productSlug}`}
              className="font-semibold text-ink hover:text-primary"
            >
              {item.name}
            </Link>
          ) : (
            <span className="font-semibold text-ink">{item.name}</span>
          )}
          <div className="mt-1">
            {item.productSlug ? (
              item.categoryName && (
                <span className="text-xs text-ink-subtle">{item.categoryName}</span>
              )
            ) : (
              <Badge tone="accent">Custom sourcing</Badge>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => quoteList.remove(item.id)}
          className="-m-1 rounded-control p-2 text-ink-subtle transition-colors hover:bg-danger-soft hover:text-danger"
          aria-label={`Remove ${item.name}`}
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-[auto_auto_minmax(0,1fr)] sm:items-end">
        {item.optionValues && item.optionValues.length > 0 ? (
          <div className="min-w-40">
            <label htmlFor={`${id}-option`} className={labelClass}>
              {item.optionLabel ?? "Grade"}
            </label>
            <select
              id={`${id}-option`}
              value={item.option ?? ""}
              onChange={(e) => quoteList.update(item.id, { option: e.target.value || undefined })}
              className={controlStyles(false, "h-10 w-full")}
            >
              <option value="">To be confirmed</option>
              {item.optionValues.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <span className="hidden sm:block" />
        )}
        <div>
          <label htmlFor={`${id}-qty`} className={labelClass}>
            Quantity
          </label>
          <QuantityInput
            id={`${id}-qty`}
            quantity={item.quantity}
            unit={item.unit}
            hasError={!!error}
            describedBy={error ? `${id}-error` : undefined}
            onChange={(next) => quoteList.update(item.id, next)}
          />
        </div>
        <div>
          <label htmlFor={`${id}-packaging`} className={labelClass}>
            Packaging <span className="font-normal text-ink-subtle">(optional)</span>
          </label>
          <input
            id={`${id}-packaging`}
            value={packaging}
            maxLength={120}
            placeholder="e.g. 5 × 1 kg"
            onChange={(e) => {
              setPackaging(e.target.value);
              quoteList.update(item.id, { packaging: e.target.value.trim() || undefined });
            }}
            className={controlStyles(false, "h-10 w-full")}
          />
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </li>
  );
}
