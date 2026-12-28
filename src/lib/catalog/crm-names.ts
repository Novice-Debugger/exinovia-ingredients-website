import aliases from "@content/catalog/aliases.json";
import { aliasesFileSchema } from "./schema";

let cached: ReadonlyMap<string, readonly string[]> | undefined;

/**
 * CRM-only names per product slug (misspellings, strength listings, plain herb names) from
 * aliases.json. Used to recognise ingredients in emails, supplier lists and CRM search; never shown
 * on the website.
 */
export function crmMatchNames(): ReadonlyMap<string, readonly string[]> {
  cached ??= new Map(
    Object.entries(aliasesFileSchema.parse(aliases)).map(([slug, names]) => [
      slug,
      names.crm ?? [],
    ]),
  );
  return cached;
}

/** A product's public alternative names plus its CRM-only ones. */
export const allNames = (product: { slug: string; aka?: readonly string[] }) => [
  ...(product.aka ?? []),
  ...(crmMatchNames().get(product.slug) ?? []),
];
