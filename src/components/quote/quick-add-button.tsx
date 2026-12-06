"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { quoteConfig } from "@/config/quote";
import { cn } from "@/lib/utils";
import type { QuoteProductSummary } from "./product-summary";
import { quoteList, useQuoteList } from "./quote-store";

/** One-click "add" for product lists; grade and quantity can be adjusted on the quote page. */
export function QuickAddButton({
  product,
  className,
}: {
  product: QuoteProductSummary;
  className?: string;
}) {
  const { items, ready } = useQuoteList();
  const [justAdded, setJustAdded] = useState(false);
  const inList = ready && items.some((item) => item.productSlug === product.slug);

  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(false), 1800);
    return () => clearTimeout(timer);
  }, [justAdded]);

  function add() {
    quoteList.add({
      productSlug: product.slug,
      name: product.name,
      categoryName: product.categoryName,
      optionLabel: product.optionLabel,
      optionValues: product.optionValues,
      quantity: quoteConfig.defaultQuantity,
      unit: quoteConfig.defaultUnit,
    });
    setJustAdded(true);
  }

  return (
    <button
      type="button"
      onClick={add}
      disabled={inList && !justAdded}
      aria-label={
        inList ? `${product.name} is in your quote list` : `Add ${product.name} to quote list`
      }
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors",
        inList
          ? "border-success/30 bg-success-soft text-success"
          : "border-primary/25 text-primary hover:bg-primary hover:text-primary-foreground",
        className,
      )}
    >
      {inList ? (
        <Check className="size-4" aria-hidden="true" />
      ) : (
        <Plus className="size-4" aria-hidden="true" />
      )}
      <span>{inList ? (justAdded ? "Added" : "In list") : "Add"}</span>
    </button>
  );
}
