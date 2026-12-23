/**
 * Links an ingredient name typed by the team (or found in a spreadsheet) to a catalogue product,
 * by its name or one of its alternative names. Names not in the catalogue stay as free text.
 */

export interface ResolvedIngredient {
  /** Catalogue slug, or "x:" + the normalised name for free text. Unique per ingredient. */
  key: string;
  slug?: string;
  name: string;
}

export interface IngredientMatcher {
  resolve(name: string): ResolvedIngredient | undefined;
  /** Catalogue name for a slug. */
  nameOf(slug: string): string | undefined;
}

export const normaliseName = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function createIngredientMatcher(
  products: readonly { slug: string; name: string; aka?: readonly string[] }[],
): IngredientMatcher {
  const bySlug = new Map(products.map((p) => [p.slug, p.name]));
  const byName = new Map<string, { slug: string; name: string }>();
  // Product names first, so an alternative name never hides another product's own name.
  for (const p of products)
    if (!byName.has(normaliseName(p.name))) byName.set(normaliseName(p.name), p);
  for (const p of products)
    for (const alias of p.aka ?? [])
      if (!byName.has(normaliseName(alias))) byName.set(normaliseName(alias), p);

  return {
    resolve(raw) {
      const name = raw.replace(/\s+/g, " ").trim();
      const key = normaliseName(name);
      if (!key) return undefined;
      const product =
        byName.get(key) ?? (bySlug.has(name) ? { slug: name, name: bySlug.get(name)! } : undefined);
      return product
        ? { key: product.slug, slug: product.slug, name: product.name }
        : { key: `x:${key}`, name };
    },
    nameOf: (slug) => bySlug.get(slug),
  };
}
