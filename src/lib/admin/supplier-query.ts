import { getCatalog } from "@/lib/catalog";
import { allNames } from "@/lib/catalog/crm-names";
import { productHref } from "@/lib/catalog/links";
import { createIngredientMatcher, type IngredientMatcher } from "./ingredient-match";
import type { SupplierFilter } from "./suppliers";

let matcher: IngredientMatcher | undefined;

/** Links typed ingredient names to the website catalogue. */
export function getIngredientMatcher(): IngredientMatcher {
  // Public alternative names and the CRM-only ones (misspellings, strengths, plain herb names).
  matcher ??= createIngredientMatcher(
    getCatalog().products.map((p) => ({ slug: p.slug, name: p.name, aka: allNames(p) })),
  );
  return matcher;
}

export const catalogueIngredientNames = () => getCatalog().products.map((p) => p.name);

/** Public catalogue page of a linked ingredient. */
export function ingredientPageHref(slug: string | undefined) {
  const product = slug ? getCatalog().getProduct(slug) : undefined;
  return product ? productHref(product) : undefined;
}

type Params = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) =>
  ((Array.isArray(value) ? value[0] : value) ?? "").trim().slice(0, 200) || undefined;

/** The list filters, read from the query string (shared by the page and the CSV export). */
export function supplierFilterFromParams(params: Params) {
  const ingredientText = one(params.ingredient);
  const rating = Number(one(params.rating));
  const filter: SupplierFilter = {
    query: one(params.q),
    location: one(params.location),
    ingredient: ingredientText ? getIngredientMatcher().resolve(ingredientText) : undefined,
    type: one(params.type),
    status: one(params.status),
    certification: one(params.certification),
    minRating: rating >= 1 && rating <= 5 ? rating : undefined,
  };
  const values = {
    ingredient: ingredientText ?? "",
    q: filter.query ?? "",
    location: filter.location ?? "",
    type: filter.type ?? "",
    status: filter.status ?? "",
    certification: filter.certification ?? "",
    rating: filter.minRating ? String(filter.minRating) : "",
  };
  const queryString = new URLSearchParams(Object.entries(values).filter(([, v]) => v)).toString();
  return { filter, values, queryString, active: queryString.length > 0 };
}

export const paramsFromUrl = (url: URL): Params => Object.fromEntries(url.searchParams.entries());

/** Catalogue name of a linked ingredient. */
export const ingredientName = (slug: string) => getCatalog().getProduct(slug)?.name;
