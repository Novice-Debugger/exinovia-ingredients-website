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

/** One of the six catalogue categories customers browse, e.g. "Herbal extracts". */
export const segmentSchema = z.strictObject({
  /** Also the category's web address: /ingredients/<id>. */
  id: slugSchema,
  name: text,
  /** Menu, table and badge label, e.g. "Cosmetic ingredients". */
  label: text,
  /** Label in the catalogue itself, where it differs from the menu's. */
  listLabel: text.optional(),
  /** Short label for home page tiles and shortcuts, e.g. "Cosmetics". */
  shortLabel: text,
  /** Completes "Allantoin is …" on ingredient pages, e.g. "a cosmetic ingredient". */
  noun: text,
  /** Category illustration in `public/`, e.g. "/images/home/category-vitamins.webp". */
  image: z.string().regex(/^\/[\w/.-]+\.(svg|png|jpe?g|webp)$/, "must be a path in public/"),
  /** Text alternative for `image`. */
  imageAlt: text,
  /** Icon name from `src/components/ui/icon.tsx`. */
  icon: text,
  /** Introduction on the category page; also its search-engine description. */
  description: text,
});

/** An industry ingredients are used in: a catalogue filter and page information, never a page. */
export const industrySchema = z.strictObject({ id: slugSchema, name: text, icon: text });

export const categoriesFileSchema = z.strictObject({
  segments: z.array(segmentSchema).min(1),
  industries: z.array(industrySchema).min(1),
});

export const productOptionsSchema = z.strictObject({
  /** What the choice is called, e.g. "Grade", "Strength", "Type". */
  label: text,
  values: z.array(text).min(1),
});

export const productSchema = z.strictObject({
  slug: slugSchema,
  name: text,
  /** Confirmed INCI name only. */
  inci: text.optional(),
  /** Confirmed CAS registry number(s) only. */
  cas: text.optional(),
  /** Alternative names, used for search and shown on the ingredient page. */
  aka: z.array(text).optional(),
  /** Physical form, e.g. "Powder". */
  form: text.optional(),
  /** Grades / strengths / types the customer can specify in a requirement. */
  options: productOptionsSchema.optional(),
  /** Ids of industries in `categories.json`. */
  industries: z.array(slugSchema).default([]),
  /** Product types it is used in, e.g. "serums". Never health claims. */
  uses: z.array(text).default([]),
  /** Typical specification rows. */
  specifications: z.array(z.strictObject({ label: text, value: text })).default([]),
  /** Slugs of ingredients it is commonly formulated with. */
  formulatedWith: z.array(slugSchema).default([]),
  /** The same for ingredients that are not in the catalogue, as plain text. */
  alsoUsedWith: z.array(text).default([]),
});

export const productFileSchema = z.strictObject({
  /** `id` of a segment in `categories.json`. */
  category: slugSchema,
  products: z.array(productSchema),
});

/**
 * aliases.json: alternative names per product slug, kept apart from the product files so a new
 * workbook import does not remove them. "public" names are shown as "Also known as" and used in
 * search; "crm" names are only used by the CRM to recognise ingredients (misspellings, strengths,
 * plain herb names) and are never shown on the website.
 */
export const aliasesFileSchema = z.record(
  slugSchema,
  z.strictObject({ public: z.array(text).optional(), crm: z.array(text).optional() }),
);

/**
 * removed.json: ingredients (slug → the category they were in) and categories removed from the
 * catalogue. Their old web addresses redirect to the category, or to the catalogue.
 */
export const removedFileSchema = z.strictObject({
  products: z.record(slugSchema, slugSchema),
  categories: z.array(slugSchema),
});

export type RemovedFile = z.output<typeof removedFileSchema>;
export type SegmentData = z.output<typeof segmentSchema>;
export type Industry = z.output<typeof industrySchema>;
export type ProductData = z.output<typeof productSchema>;
