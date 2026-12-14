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

export function toListing(catalog: Catalog, categorySlug: string) {
  const category = catalog.getCategory(categorySlug);
  const columns: ListingColumn[] = (category?.listingAttributes ?? []).map((key) => ({
    key,
    label: catalog.attributeDefinitions[key]?.label ?? key,
    italic: catalog.attributeDefinitions[key]?.format === "italic",
  }));
  const rows: ListingRow[] = catalog.getProductsInCategory(categorySlug).map((product) => ({
    ...toProductSummary(catalog, product),
    aka: product.aka ?? [],
    values: Object.fromEntries(columns.map((c) => [c.key, product.attributes?.[c.key] ?? ""])),
  }));
  return { columns, rows };
}
