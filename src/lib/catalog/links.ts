/** URL helpers, so route structure is defined in one place. */
export const productHref = (slug: string) => `/products/${slug}`;

/** Every segment has its own page listing all of its ingredients. */
export const segmentHref = (segment: { id: string }) => `/segments/${segment.id}`;
