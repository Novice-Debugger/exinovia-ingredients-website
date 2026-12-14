import type { Catalog, Product } from "./catalog";
import type { SearchDocument } from "./search";

/** Converters from catalogue entities to the small, serializable shapes client components need. */

/** Serializable product info for client components (enquiry forms, listings). */
export interface ProductSummary {
  slug: string;
  name: string;
  /** The category customers see: the product's segment, e.g. "Herbal Extracts". */
  categoryName?: string;
  optionLabel?: string;
  optionValues?: string[];
}

export function toProductSummary(catalog: Catalog, product: Product): ProductSummary {
  return {
    slug: product.slug,
    name: product.name,
    categoryName: catalog.getSegmentOf(product)?.name,
    optionLabel: product.options?.label,
    optionValues: product.options?.values,
  };
}

export function toSearchDocument(catalog: Catalog, product: Product): SearchDocument {
  const segment = catalog.getSegmentOf(product);
  return {
    slug: product.slug,
    name: product.name,
    aka: product.aka ?? [],
    categorySlug: segment?.id ?? "",
    categoryName: segment?.name ?? "",
    keywords: [
      ...catalog.getPublicAttributes(product).map((attribute) => attribute.value),
      // Group names ("Surfactants & Cleansing Agents") are not shown but help people search by type.
      ...groupNames(catalog, product),
    ],
  };
}

const groupNames = (catalog: Catalog, product: Product) =>
  [product.category, ...(product.alsoListedIn ?? [])].flatMap(
    (slug) => catalog.getCategory(slug)?.name ?? [],
  );

export interface ListingColumn {
  key: string;
  label: string;
  italic: boolean;
}

export interface ListingRow extends ProductSummary {
  aka: string[];
  values: Record<string, string>;
  /** Searchable but not displayed (e.g. product group names). */
  keywords: string[];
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

/** Every ingredient in a segment, with the segment's columns and data-driven filters. */
export function toListing(catalog: Catalog, segmentId: string): Listing {
  const segment = catalog.getSegment(segmentId);
  const columns = (segment?.listingAttributes ?? []).map((key) => attributeColumn(catalog, key));
  const filterKeys = segment?.filterAttributes ?? [];
  const valueKeys = [...new Set([...columns.map((c) => c.key), ...filterKeys])];
  const rows: ListingRow[] = catalog.getProductsInSegment(segmentId).map((product) => ({
    ...toProductSummary(catalog, product),
    aka: product.aka ?? [],
    values: Object.fromEntries(valueKeys.map((key) => [key, product.attributes?.[key] ?? ""])),
    keywords: groupNames(catalog, product),
  }));
  const facets = filterKeys.map((key) =>
    buildFacet(key, attributeColumn(catalog, key).label, rows),
  );
  return { columns, rows, facets: usefulFacets(facets) };
}
