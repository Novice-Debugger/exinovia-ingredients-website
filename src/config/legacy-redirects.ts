/**
 * Permanent redirects for retired URLs. Ingredients used to be organised into product groups with
 * their own pages at /categories/<slug>; each address now goes to the category (segment) page that
 * covered it. The list is frozen: the groups no longer exist in the catalogue data.
 * Imported by next.config.ts, so this file must only use relative imports.
 */
export interface Redirect {
  source: string;
  destination: string;
  permanent: true;
}

/** Former product group slug → segment id. */
const formerGroups: Record<string, string> = {
  "skin-hair-actives": "cosmetics-personal-care",
  "emulsifiers-conditioners": "cosmetics-personal-care",
  surfactants: "cosmetics-personal-care",
  "preservatives-antioxidants": "cosmetics-personal-care",
  "thickeners-gums": "cosmetics-personal-care",
  "emollients-humectants": "cosmetics-personal-care",
  "carrier-oils": "cosmetics-personal-care",
  "butters-waxes": "cosmetics-personal-care",
  "uv-filters-pigments": "cosmetics-personal-care",
  exfoliants: "cosmetics-personal-care",
  "acids-alkalis-salts": "cosmetics-personal-care",
  solvents: "cosmetics-personal-care",
  "ready-bases": "cosmetics-personal-care",
  "lab-supplies": "cosmetics-personal-care",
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
    { source: "/categories", destination: "/products", permanent: true },
    ...Object.entries(formerGroups).map(([slug, segment]) => ({
      source: `/categories/${slug}`,
      destination: `/segments/${segment}`,
      permanent: true as const,
    })),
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
