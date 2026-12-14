import type { Catalog, Segment } from "./catalog";

/** URL helpers, so route structure is defined in one place. */
export const productHref = (slug: string) => `/products/${slug}`;
export const categoryHref = (slug: string) => `/categories/${slug}`;

/**
 * A segment with a single category links straight to that category (a separate segment page would
 * only repeat it); segments with several categories get their own overview page.
 */
export function segmentHref(catalog: Catalog, segment: Segment): string {
  const categories = catalog.getCategoriesInSegment(segment.id);
  return categories.length === 1 && categories[0]
    ? categoryHref(categories[0].slug)
    : `/segments/${segment.id}`;
}
