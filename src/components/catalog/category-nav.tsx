import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/** Sidebar list of all categories. Static except for the highlighted entry. */
export function CategoryNav({ activeSlug }: { activeSlug?: string }) {
  const catalog = getCatalog();
  return (
    <nav aria-label="Categories" className="sticky top-24">
      <p className="mb-3 text-xs font-semibold tracking-wide text-ink-subtle uppercase">
        Categories
      </p>
      <ul className="space-y-0.5">
        {catalog.categories.map((item) => {
          const active = item.slug === activeSlug;
          return (
            <li key={item.slug}>
              <Link
                href={`/categories/${item.slug}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-primary-soft font-semibold text-primary"
                    : "text-ink-muted hover:bg-surface hover:text-ink",
                )}
              >
                <span>{item.name}</span>
                <span className="text-xs text-ink-subtle tabular-nums">{item.productCount}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
