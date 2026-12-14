import type { Catalog, Product } from "./catalog";
import type { SearchDocument } from "./search";

/** Converters from catalogue entities to the small, serializable shapes client components need. */

/** Serializable product info for client components (enquiry forms, listings). */
export interface ProductSummary {
  slug: string;
  name: string;
  categoryName?: string;
  optionLabel?: string;
  optionValues?: string[];
}

export function toProductSummary(catalog: Catalog, product: Product): ProductSummary {
  return {
    slug: product.slug,
    name: product.name,
    categoryName: catalog.getCategory(product.category)?.name,
    optionLabel: product.options?.label,
    optionValues: product.options?.values,
  };
}

export function toSearchDocument(catalog: Catalog, product: Product): SearchDocument {
  return {
    slug: product.slug,
    name: product.name,
    aka: product.aka ?? [],
    categorySlug: product.category,
    categoryName: catalog.getCategory(product.category)?.name ?? "",
    keywords: catalog.getPublicAttributes(product).map((attribute) => attribute.value),
  };
}

export interface ListingColumn {
  key: string;
  label: string;
  italic: boolean;
}

export interface ListingRow extends ProductSummary {
  aka: string[];
  values: Record<string, string>;
}

/** A filter offered above a listing. Options are derived from the listed rows (Blueprint WS05). */
export interface ListingFacet {
  key: string;
  label: string;
  /** Most common first, then alphabetical. */
  options: { value: string; count: number }[];
}

export interface Listing {
  columns: ListingColumn[];
  rows: ListingRow[];
  facets: ListingFacet[];
}

const attributeColumn = (catalog: Catalog, key: string): ListingColumn => ({
  key,
  label: catalog.attributeDefinitions[key]?.label ?? key,
  italic: catalog.attributeDefinitions[key]?.format === "italic",
});

/** Builds a facet from the distinct non-empty values of `key` across `rows`. */
export function buildFacet(key: string, label: string, rows: ListingRow[]): ListingFacet {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = row.values[key];
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const options = [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  return { key, label, options };
}

/** A facet is only useful when it can narrow the list to more than one distinct group. */
const usefulFacets = (facets: ListingFacet[]) => facets.filter((f) => f.options.length > 1);

export function toListing(catalog: Catalog, categorySlug: string): Listing {
  const category = catalog.getCategory(categorySlug);
  const columns = (category?.listingAttributes ?? []).map((key) => attributeColumn(catalog, key));
  const valueKeys = [
    ...new Set([...columns.map((c) => c.key), ...(category?.filterAttributes ?? [])]),
  ];
  const rows: ListingRow[] = catalog.getProductsInCategory(categorySlug).map((product) => ({
    ...toProductSummary(catalog, product),
    aka: product.aka ?? [],
    values: Object.fromEntries(valueKeys.map((key) => [key, product.attributes?.[key] ?? ""])),
  }));
  const facets = (category?.filterAttributes ?? []).map((key) =>
    buildFacet(key, attributeColumn(catalog, key).label, rows),
  );
  return { columns, rows, facets: usefulFacets(facets) };
}

/** Every ingredient in a segment, with its category as a column and a filter. */
export function toSegmentListing(catalog: Catalog, segmentId: string): Listing {
  const columns: ListingColumn[] = [{ key: "category", label: "Category", italic: false }];
  const bySlug = new Map<string, ListingRow>();
  for (const category of catalog.getCategoriesInSegment(segmentId)) {
    for (const product of catalog.getProductsInCategory(category.slug)) {
      const existing = bySlug.get(product.slug);
      // A product listed in two categories of the segment appears once, under its own category.
      if (existing) {
        if (product.category === category.slug) existing.values.category = category.name;
        continue;
      }
      bySlug.set(product.slug, {
        ...toProductSummary(catalog, product),
        aka: product.aka ?? [],
        values: { category: category.name },
      });
    }
  }
  const rows = [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { columns, rows, facets: usefulFacets([buildFacet("category", "Category", rows)]) };
}
