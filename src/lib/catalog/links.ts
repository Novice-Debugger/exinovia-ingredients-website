/** URL helpers, so route structure is defined in one place. */
export const CATALOGUE_PATH = "/ingredients";

export const segmentHref = (segment: { id: string }) => `${CATALOGUE_PATH}/${segment.id}`;

export const productHref = (product: { slug: string; category: string }) =>
  `${CATALOGUE_PATH}/${product.category}/${product.slug}`;
