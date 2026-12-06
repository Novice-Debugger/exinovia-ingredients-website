import { z } from "zod";

/**
 * Schemas for the catalog data files in `content/catalog`.
 * Every file is validated when the catalog loads, so a typo fails `npm run build`/`npm test`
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
});

export const attributeDefinitionsSchema = z.record(
  z.string().regex(/^[a-z][a-zA-Z0-9]*$/, "attribute keys must be camelCase"),
  attributeDefinitionSchema,
);

export const categoryGroupSchema = z.strictObject({
  id: slugSchema,
  name: text,
  description: text.optional(),
});

export const categorySchema = z.strictObject({
  slug: slugSchema,
  name: text,
  /** `id` of a group in the same file. */
  group: slugSchema,
  /** Icon name from `src/components/ui/icon.tsx`. Unknown names fall back to a default icon. */
  icon: text,
  /** One-line summary for cards. */
  summary: text,
  /** Longer intro shown on the category page. */
  description: text,
  /** Attribute keys shown as columns in the category product list. */
  listingAttributes: z.array(z.string()).default([]),
});

export const categoriesFileSchema = z.strictObject({
  groups: z.array(categoryGroupSchema).min(1),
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
  /** Grades / strengths / types the customer picks from when requesting a quote. */
  options: productOptionsSchema.optional(),
  /** Keyed by the attribute definitions in `attributes.json`. */
  attributes: z.record(z.string(), text).optional(),
  description: text.optional(),
  /** Featured products are highlighted on the home page. */
  featured: z.boolean().optional(),
});

export const productFileSchema = z.strictObject({
  category: slugSchema,
  products: z.array(productSchema),
});

export type AttributeDefinition = z.output<typeof attributeDefinitionSchema>;
export type AttributeDefinitions = Record<string, AttributeDefinition>;
export type CategoryGroupData = z.output<typeof categoryGroupSchema>;
export type CategoryData = z.output<typeof categorySchema>;
export type ProductData = z.output<typeof productSchema>;
