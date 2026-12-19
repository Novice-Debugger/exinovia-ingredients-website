/**
 * Permanent redirects for retired URLs. Ingredients used to be organised into product groups with
 * their own pages at /categories/<slug>; each address now goes to the category page that covered it. The list is frozen: the groups no longer exist in the catalogue data.
 * Imported by next.config.ts, so this file must only use relative imports.
 */
export interface Redirect {
  source: string;
  destination: string;
  permanent: true;
}

/** Former product group slug → category id. */
const formerGroups: Record<string, string> = {
  "skin-hair-actives": "cosmetics",
  "emulsifiers-conditioners": "cosmetics",
  surfactants: "cosmetics",
  "preservatives-antioxidants": "cosmetics",
  "thickeners-gums": "cosmetics",
  "emollients-humectants": "cosmetics",
  "carrier-oils": "cosmetics",
  "butters-waxes": "cosmetics",
  "uv-filters-pigments": "cosmetics",
  exfoliants: "cosmetics",
  "acids-alkalis-salts": "cosmetics",
  solvents: "cosmetics",
  "ready-bases": "cosmetics",
  "lab-supplies": "cosmetics",
  "essential-oils": "essential-oils",
  "mint-aroma-chemicals": "essential-oils",
  "spice-oils-oleoresins": "essential-oils",
  "herbal-extracts": "herbal-extracts",
  "standardised-actives": "nutraceuticals",
  vitamins: "vitamins",
  minerals: "minerals",
  "clays-earths": "minerals",
};

export function legacyCategoryRedirects(): Redirect[] {
  return [
    { source: "/categories", destination: "/ingredients", permanent: true },
    ...Object.entries(formerGroups).map(([slug, category]) => ({
      source: `/categories/${slug}`,
      destination: `/ingredients/${category}`,
      permanent: true as const,
    })),
  ];
}

/**
 * Former catalogue addresses: /products and /segments/<id>. Ingredient pages moved from
 * /products/<slug>, which src/app/products/[slug]/route.ts redirects (it needs each one's category).
 */
export function catalogueRedirects(): Redirect[] {
  return [
    { source: "/products", destination: "/ingredients", permanent: true },
    {
      source: "/segments/cosmetics-personal-care",
      destination: "/ingredients/cosmetics",
      permanent: true,
    },
    ...["essential-oils", "herbal-extracts", "nutraceuticals", "vitamins", "minerals"].map(
      (id) => ({
        source: `/segments/${id}`,
        destination: `/ingredients/${id}`,
        permanent: true as const,
      }),
    ),
  ];
}

/**
 * Pages removed from the site, sent to the page that now covers them. Industries are shown on the
 * home page ("Industries we serve") and have no page of their own; custom sourcing requests are made
 * with the enquiry form.
 */
export function retiredPageRedirects(): Redirect[] {
  return [
    { source: "/industries", destination: "/", permanent: true },
    { source: "/approach", destination: "/about", permanent: true },
    { source: "/custom-sourcing", destination: "/quote", permanent: true },
  ];
}
