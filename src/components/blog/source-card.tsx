import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import type { Product } from "@/lib/catalog";
import { productHref } from "@/lib/catalog/links";
import { cn } from "@/lib/utils";
import { SourceButton } from "./source-button";

/** "Source this ingredient": the article's ingredient, with its enquiry and catalogue links. */
export function SourceCard({ product, className }: { product: Product; className?: string }) {
  const identifiers = [product.inci && `INCI: ${product.inci}`, product.cas && `CAS ${product.cas}`]
    .filter(Boolean)
    .join(" · ");
  return (
    <aside
      aria-label={`Source ${product.name}`}
      className={cn(
        "relative overflow-hidden rounded-[20px] border border-line bg-surface p-5",
        className,
      )}
    >
      <Topo name="faq-card" className="opacity-70" />
      <div className="relative">
        <p className="text-[11.5px] font-bold tracking-[0.14em] text-teal-text uppercase">
          Source this ingredient
        </p>
        <p className="mt-2 font-display text-[22px] leading-[1.25] font-bold text-primary">
          {product.name}
        </p>
        {identifiers && <p className="mt-0.5 text-sm text-ink-muted italic">{identifiers}</p>}
        <p className="mt-3 inline-flex rounded-full bg-canvas px-3 py-[5px] text-[13px] font-semibold text-accent-strong">
          From 1 kg for feasible ingredients
        </p>
        <SourceButton slug={product.slug} name={product.name} />
        <Link
          href={productHref(product)}
          className="mt-2.5 flex h-[46px] items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-line-strong bg-canvas text-[14.5px] font-semibold text-primary transition-colors hover:border-primary"
        >
          View ingredient page
          <Icon name="arrow-right" strokeWidth={2} className="size-[15px]" />
        </Link>
      </div>
    </aside>
  );
}
