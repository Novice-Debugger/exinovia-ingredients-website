import type { Catalog } from "@/lib/catalog";
import { CategoryCard } from "./category-card";

/** All categories, grouped as defined in categories.json. */
export function CategoryDirectory({
  catalog,
  headingLevel = "h2",
}: {
  catalog: Catalog;
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  return (
    <div className="space-y-12">
      {catalog.groups.map((group) => {
        const categories = catalog.getCategoriesInGroup(group.id);
        if (categories.length === 0) return null;
        return (
          <section key={group.id} aria-labelledby={`group-${group.id}`}>
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <Heading id={`group-${group.id}`} className="text-xl font-bold text-ink">
                {group.name}
              </Heading>
              {group.description && <p className="text-sm text-ink-muted">{group.description}</p>}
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
