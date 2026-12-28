import { getIngredientMatcher } from "@/lib/admin/supplier-query";
import { createReader, type Reader } from "./reader";
import { getCatalog } from "@/lib/catalog";
import { allNames } from "@/lib/catalog/crm-names";
import type { CatalogLookup } from "./enquiries";
import type { CatalogueIngredient } from "./ingredients";

/** The live catalogue as the CRM needs it. */
export function catalogLookup(): CatalogLookup {
  const catalog = getCatalog();
  const matcher = getIngredientMatcher();
  return {
    resolve: (name) => matcher.resolve(name),
    product: (slug) => {
      const product = catalog.getProduct(slug);
      return product && { name: product.name, cas: product.cas, category: product.category };
    },
  };
}

export function catalogueIngredients(): CatalogueIngredient[] {
  const catalog = getCatalog();
  return catalog.products.map((p) => ({
    slug: p.slug,
    name: p.name,
    cas: p.cas,
    inci: p.inci,
    aka: allNames(p),
    categoryId: p.category,
    categoryLabel: catalog.getSegment(p.category)?.label ?? p.category,
  }));
}

let reader: Reader | undefined;

/** The rule-based email reader, built once from the live catalogue. */
export function crmReader(): Reader {
  if (!reader) {
    const catalog = getCatalog();
    reader = createReader({
      products: catalog.products.map((p) => ({
        slug: p.slug,
        name: p.name,
        cas: p.cas,
        aka: allNames(p),
        category: p.category,
      })),
    });
  }
  return reader;
}
