/**
 * Redirects for ingredients and categories removed in the CRM's catalogue editor
 * (content/catalog/removed.json): an old ingredient address goes to its category, or to the
 * catalogue when the category is gone too; an old category address goes to the catalogue.
 * Imported by next.config.ts, so this file must only use relative imports.
 */
import categories from "../../content/catalog/categories.json";
import removed from "../../content/catalog/removed.json";

interface RemovedRedirect {
  source: string;
  destination: string;
  permanent: true;
}

interface RemovedFile {
  products: Record<string, string>;
  categories: string[];
}

export function removedCatalogueRedirects(
  file: RemovedFile = removed as RemovedFile,
  liveCategories: string[] = categories.segments.map((s) => s.id),
): RemovedRedirect[] {
  const live = new Set(liveCategories);
  return [
    ...Object.entries(file.products).map(([slug, category]) => ({
      source: `/ingredients/:category/${slug}`,
      destination: live.has(category) ? `/ingredients/${category}` : "/ingredients",
      permanent: true as const,
    })),
    ...file.categories
      .filter((id) => !live.has(id))
      .map((id) => ({
        source: `/ingredients/${id}/:slug*`,
        destination: "/ingredients",
        permanent: true as const,
      })),
  ];
}
