import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import type { Category } from "@/lib/catalog";
import { pluralize } from "@/lib/utils";

export function CategoryCard({ category }: { category: Category }) {
  return (
    <Link
      href={`/categories/${category.slug}`}
      className="group flex h-full flex-col rounded-card border border-line bg-canvas p-5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lift"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon name={category.icon} className="size-5" />
        </span>
        <span className="text-xs font-medium text-ink-subtle">
          {pluralize(category.productCount, "ingredient")}
        </span>
      </div>
      <h3 className="mt-4 font-semibold text-ink">{category.name}</h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-muted">{category.summary}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
        Explore{" "}
        <ArrowRight
          className="size-4 transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </span>
    </Link>
  );
}
