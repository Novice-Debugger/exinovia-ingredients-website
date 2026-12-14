import { company } from "@content/company";
import { getCatalog } from "@/lib/catalog";
import { interpolate, roundDownForDisplay, type ContentTokens } from "./interpolate";

/**
 * Tokens available in content copy:
 *   {companyName} {companyShortName} {companyEmail} {productCount} {categoryCount} {segmentCount}
 */
export function getContentTokens(): ContentTokens {
  const catalog = getCatalog();
  return {
    companyName: company.name,
    companyShortName: company.shortName,
    companyEmail: company.contact.email,
    productCount: roundDownForDisplay(catalog.products.length),
    categoryCount: catalog.categories.length,
    segmentCount: catalog.segments.length,
  };
}

/** Fills site-wide tokens into a content string. Server-side (reads the catalogue). */
export function fill(template: string): string {
  return interpolate(template, getContentTokens());
}
