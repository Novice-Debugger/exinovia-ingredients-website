/**
 * Permanent redirects for retired URLs. Product groups used to have their own pages at
 * /categories/<slug>; they now live inside their segment's page. Imported by next.config.ts, so
 * this file must only use relative imports.
 */
export interface Redirect {
  source: string;
  destination: string;
  permanent: true;
}

interface CategoriesFile {
  categories: { slug: string; segment: string }[];
}

export function legacyCategoryRedirects(file: CategoriesFile): Redirect[] {
  return [
    { source: "/categories", destination: "/products", permanent: true },
    ...file.categories.map((category) => ({
      source: `/categories/${category.slug}`,
      destination: `/segments/${category.segment}`,
      permanent: true as const,
    })),
  ];
}
