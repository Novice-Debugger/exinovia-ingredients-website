import { capitalize } from "./copy";
import type { Catalog, Product } from "./catalog";
import type { ListingRow } from "./listing";

/** Converters from catalogue entities to the small, serializable shapes client components need. */

/** Serializable product info for the enquiry forms. */
export interface ProductSummary {
  slug: string;
  name: string;
  optionLabel?: string;
  optionValues?: string[];
}

export function toListingRow(catalog: Catalog, product: Product): ListingRow {
  return {
    slug: product.slug,
    name: product.name,
    inci: product.inci,
    cas: product.cas,
    category: product.category,
    aka: product.aka,
    uses: product.uses.map(capitalize),
    industries: product.industries.map((id) =>
      catalog.industries.findIndex((industry) => industry.id === id),
    ),
  };
}
