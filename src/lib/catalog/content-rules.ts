import type { ProductData } from "./schema";

/**
 * House rules for catalogue content, beyond the data format: checked by the catalogue data tests
 * and by the CRM before it publishes. Messages name the ingredient or category in plain words.
 */

/** Health claims are not allowed on the website (uses must describe formulations, not effects). */
export const HEALTH_CLAIM =
  /\bpain\b|immunity|blood.?sugar|weight (loss|management)|joint|heart|liver|cures?\b/i;
/** Working notes from the ingredient workbook that must not reach the website. */
export const WORKING_NOTE = /confirm|verify|verified|to report|supplier/i;
/** Supplier names are never published. */
export const SUPPLIER_NAME = /shreeji|pioneer|silvoneer/i;

const strings = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : Array.isArray(value)
      ? value.flatMap(strings)
      : value && typeof value === "object"
        ? Object.values(value).flatMap(strings)
        : [];

export function contentProblems(
  segments: { id: string; label: string }[],
  products: { category: string; product: ProductData }[],
): string[] {
  const problems: string[] = [];
  for (const s of segments)
    if (!products.some((p) => p.category === s.id))
      problems.push(`The category “${s.label}” has no ingredients. Add some, or remove it.`);
  for (const { product: p } of products) {
    if (!/^[A-Z]/i.test(p.name))
      problems.push(`“${p.name}” must start with a letter (the A–Z list sorts by it).`);
    for (const use of p.uses)
      if (HEALTH_CLAIM.test(use))
        problems.push(
          `“${p.name}”: the use “${use}” reads as a health claim. Describe the formulation instead.`,
        );
    const text = strings(p);
    const note = text.find((t) => WORKING_NOTE.test(t));
    if (note) problems.push(`“${p.name}” contains a working note (“${note}”). Remove it.`);
    const supplier = text.find((t) => SUPPLIER_NAME.test(t));
    if (supplier) problems.push(`“${p.name}” mentions a supplier (“${supplier}”). Remove it.`);
  }
  return problems;
}
