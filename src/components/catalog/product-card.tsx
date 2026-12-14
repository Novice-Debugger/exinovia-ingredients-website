import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ProductSummary } from "@/lib/catalog/view-models";

/** Compact related-ingredient card. Related ingredients are discovery aids, never equivalents. */
export function ProductCard({ product, subtitle }: { product: ProductSummary; subtitle?: string }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex items-center justify-between gap-3 rounded-card border border-line bg-canvas p-4 transition-colors hover:border-primary/30"
    >
      <span className="min-w-0">
        <span className="line-clamp-2 font-semibold text-ink group-hover:text-primary">
          {product.name}
        </span>
        {subtitle && (
          <span className="mt-0.5 block truncate text-xs text-ink-subtle">{subtitle}</span>
        )}
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">
        View details <ArrowRight className="size-4" aria-hidden="true" />
      </span>
    </Link>
  );
}
