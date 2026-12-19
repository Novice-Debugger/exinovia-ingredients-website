import type { Catalog, Product } from "./catalog";

/**
 * Sentences for ingredient pages, written from the catalogue data so that every page has its own
 * text. Facts only: no health claims, and nothing on how or where an ingredient is made.
 */

/** "face creams" → "Face creams"; "pH adjusters" keeps its spelling. */
export function capitalize(text: string): string {
  return /^[a-z][A-Z]/.test(text) ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

/** "a, b and c" */
export function sentenceList(items: readonly string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Lower-cases a leading capital unless the word is an abbreviation or code ("CoQ10", "BHT"). */
const midSentence = (text: string) =>
  /^[A-Z][a-z-]+(?![A-Za-z]*[A-Z0-9])/.test(text)
    ? text.charAt(0).toLowerCase() + text.slice(1)
    : text;

const usesText = (product: Product, limit: number) =>
  sentenceList(product.uses.slice(0, limit).map(midSentence));

function nounFor(catalog: Catalog, product: Product) {
  if (product.category === "essential-oils" && /\boil\b/i.test(product.name)) return "an oil";
  return catalog.getSegmentOf(product).noun;
}

/** Opening paragraph, under the ingredient's name. */
export function introText(catalog: Catalog, product: Product): string {
  const uses = usesText(product, 4);
  const what = `${product.name} is ${nounFor(catalog, product)}${uses ? ` used in ${uses}` : ""}.`;
  return `${what} Exinovia supplies it from 1 kg for feasible ingredients, with the specification shared with your quotation.`;
}

/** Search-engine description: name, identifiers, quantity. */
export function metaDescription(product: Product): string {
  const ids = [product.inci && `INCI: ${product.inci}`, product.cas && `CAS ${product.cas}`]
    .filter(Boolean)
    .join(", ");
  return `Buy ${product.name}${ids ? ` (${ids})` : ""} from 1 kg for feasible ingredients. Specification shared with your quotation.`;
}

/** Overview section paragraphs. */
export function overviewParagraphs(catalog: Catalog, product: Product): string[] {
  const { name, inci, cas } = product;
  const appearance = product.specifications.find((row) => row.label === "Appearance")?.value;
  const industries = product.industries.map((id) =>
    catalog.industries.find((industry) => industry.id === id)!.name.toLowerCase(),
  );

  const identity =
    inci && cas
      ? `${name} has the INCI name ${inci} and CAS number ${cas}.`
      : inci
        ? `${name} has the INCI name ${inci}.`
        : cas
          ? `${name} has the CAS number ${cas}.`
          : "";
  const look = appearance ? `Typical appearance: ${midSentence(appearance)}.` : "";
  const uses = usesText(product, 12);
  const where = industries.length
    ? `It is used in ${sentenceList(industries)}${uses ? `, in products such as ${uses}` : ""}.`
    : "";
  return [
    [identity, look].filter(Boolean).join(" "),
    where,
    "Tell us the grade, specification and quantity you need, and we will confirm the details with your quotation.",
  ].filter(Boolean);
}
