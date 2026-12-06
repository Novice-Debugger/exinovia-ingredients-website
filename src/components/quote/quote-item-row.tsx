"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { controlStyles } from "@/components/ui/form-controls";
import type { BasketItem } from "@/lib/quote/basket";
import { QuantityInput } from "./quantity-input";
import { quoteList } from "./quote-store";

export function QuoteItemRow({ item, error }: { item: BasketItem; error?: string }) {
  const id = `item-${item.id}`;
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
              <Badge tone="accent">Custom request</Badge>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => quoteList.remove(item.id)}
          className="-m-1 rounded-full p-2 text-ink-subtle transition-colors hover:bg-danger-soft hover:text-danger"
          aria-label={`Remove ${item.name}`}
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        {item.optionValues && item.optionValues.length > 0 && (
          <div className="min-w-40 flex-1 sm:flex-none">
            <label
              htmlFor={`${id}-option`}
              className="mb-1 block text-xs font-medium text-ink-muted"
            >
              {item.optionLabel ?? "Option"}
            </label>
            <select
              id={`${id}-option`}
              value={item.option ?? ""}
              onChange={(e) => quoteList.update(item.id, { option: e.target.value || undefined })}
              className={controlStyles(false, "h-10 w-full")}
            >
              <option value="">Not sure / any</option>
              {item.optionValues.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor={`${id}-qty`} className="mb-1 block text-xs font-medium text-ink-muted">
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
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </li>
  );
}
