import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import type { Catalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { CategoryCard } from "./category-card";

/** The full portfolio: every segment with its categories, in the order of categories.json. */
export function SegmentDirectory({
  catalog,
  headingLevel = "h2",
}: {
  catalog: Catalog;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  return (
    <div className="space-y-14">
      {catalog.segments.map((segment) => {
        const categories = catalog.getCategoriesInSegment(segment.id);
        if (categories.length === 0) return null;
        return (
          <section key={segment.id} aria-labelledby={`segment-${segment.id}`}>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Icon name={segment.icon} className="size-5" />
                </span>
                <div>
                  <Heading id={`segment-${segment.id}`} className="text-xl font-bold text-ink">
                    {segment.name}
                  </Heading>
                  <p className="text-sm text-ink-muted">{segment.summary}</p>
                </div>
              </div>
              {categories.length > 1 && (
                <Link
                  href={segmentHref(catalog, segment)}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                >
                  Segment overview <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {categories.map((category) => (
                <CategoryCard key={category.slug} category={category} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
