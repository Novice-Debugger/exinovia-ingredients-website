import Link from "next/link";
import { QuickAddButton } from "@/components/quote/quick-add-button";
import type { QuoteProductSummary } from "@/components/quote/product-summary";

export function ProductCard({
  product,
  subtitle,
}: {
  product: QuoteProductSummary;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-card border border-line bg-canvas p-4 transition-colors hover:border-primary/30">
      <div className="min-w-0">
        <Link
          href={`/products/${product.slug}`}
          className="line-clamp-2 font-semibold text-ink hover:text-primary"
        >
          {product.name}
        </Link>
        {subtitle && <p className="mt-0.5 truncate text-xs text-ink-subtle">{subtitle}</p>}
      </div>
      <QuickAddButton product={product} />
    </div>
  );
}
