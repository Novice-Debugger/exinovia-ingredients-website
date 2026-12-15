import { z } from "zod";

/**
 * Schemas for the catalogue data files in `content/catalog`.
 * Every file is validated when the catalogue loads, so a typo fails `npm run build`/`npm test`
 * instead of shipping a broken page.
 */

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be lowercase kebab-case (a-z, 0-9, hyphens)");

const text = z.string().trim().min(1, "must not be empty");

export const attributeDefinitionSchema = z.strictObject({
  label: text,
  /** How the value is displayed. `italic` suits botanical names. */
  format: z.enum(["text", "italic"]).default("text"),
  /**
   * `internal` attributes stay in the data files but are never shown on the website, used in
   * search or emitted in structured data (e.g. unverified traditional-use claims).
   */
  visibility: z.enum(["public", "internal"]).default("public"),
  /**
   * Where the attribute appears on the ingredient profile (Blueprint WS06): `identity` under
   * "01 Identify" (names and identifiers), `characteristics` under "02 Understand".
   */
  group: z.enum(["identity", "characteristics"]).default("characteristics"),
});

export const attributeDefinitionsSchema = z.record(
  z.string().regex(/^[a-z][a-zA-Z0-9]*$/, "attribute keys must be camelCase"),
  attributeDefinitionSchema,
);

/** A top-level portfolio segment (e.g. "Herbal Extracts"), as defined in the brand foundation. */
export const segmentSchema = z.strictObject({
  id: slugSchema,
  name: text,
  /** Menu and footer label, e.g. "Cosmetic ingredients". */
  label: text,
  /** Short label for home page tiles and shortcuts, e.g. "Cosmetics". */
  shortLabel: text,
  /** Category illustration in `public/`, e.g. "/categories/vitamins.svg". */
  image: z.string().regex(/^\/[\w/.-]+\.(svg|png|jpe?g|webp)$/, "must be a path in public/"),
  /** Text alternative for `image`. */
  imageAlt: text,
  /** Approved category expression (Website Blueprint WS06), e.g. "The Essence of Discovery." */
  headline: text,
  /** Icon name from `src/components/ui/icon.tsx`. */
  icon: text,
  /** Category accent colour (#RRGGBB). Subordinate to corporate colours; never the only cue. */
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a #RRGGBB colour"),
  /** One-line scope statement for cards. */
  summary: text,
  /** Longer introduction for the segment page. */
  description: text,
  /** Public attribute keys shown as columns in the segment's ingredient list. */
  listingAttributes: z.array(z.string()).default([]),
  /** Public attribute keys offered as filters on the segment page (values come from the data). */
  filterAttributes: z.array(z.string()).default([]),
});

/**
 * A product group. Groups organise the product files (one file per group) and their names act as
 * extra search keywords, but they are not shown on the website: customers browse the segments.
 */
export const categorySchema = z.strictObject({
  slug: slugSchema,
  name: text,
  /** `id` of a segment in the same file. */
  segment: slugSchema,
});

export const categoriesFileSchema = z.strictObject({
  segments: z.array(segmentSchema).min(1),
  categories: z.array(categorySchema).min(1),
});

export const productOptionsSchema = z.strictObject({
  /** What the choice is called, e.g. "Grade", "Strength", "Type". */
  label: text,
  values: z.array(text).min(1),
});

export const productSchema = z.strictObject({
  slug: slugSchema,
  name: text,
  /** Alternative names, used for search and shown under the product name. */
  aka: z.array(text).optional(),
  /** Grades / strengths / types the customer can specify in a requirement. */
  options: productOptionsSchema.optional(),
  /** Keyed by the attribute definitions in `attributes.json`. */
  attributes: z.record(z.string(), text).optional(),
  description: text.optional(),
  /** Other categories this product also appears in (its file's category stays the primary one). */
  alsoListedIn: z.array(slugSchema).optional(),
  /** Featured products are highlighted on the home page. */
  featured: z.boolean().optional(),
});

export const productFileSchema = z.strictObject({
  category: slugSchema,
  products: z.array(productSchema),
});

export type AttributeDefinition = z.output<typeof attributeDefinitionSchema>;
export type AttributeDefinitions = Record<string, AttributeDefinition>;
export type SegmentData = z.output<typeof segmentSchema>;
export type CategoryData = z.output<typeof categorySchema>;
export type ProductData = z.output<typeof productSchema>;
