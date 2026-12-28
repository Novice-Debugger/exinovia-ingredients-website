import type { CatalogSource } from "@/lib/catalog/catalog";
import aliases from "./aliases.json";
import categories from "./categories.json";
import cosmetics from "./products/cosmetics.json";
import essentialOils from "./products/essential-oils.json";
import herbalExtracts from "./products/herbal-extracts.json";
import minerals from "./products/minerals.json";
import nutraceuticals from "./products/nutraceuticals.json";
import vitamins from "./products/vitamins.json";
import removed from "./removed.json";

/**
 * Registry of catalog data files, one product file per category. The catalogue is edited in the CRM
 * (Website catalogue), which writes these files and this registry when it publishes. A test fails
 * if a file in `products/` is not registered here.
 *
 * Alternative names live in aliases.json: "public" names show as "Also known as"; "crm" names only
 * help the CRM recognise ingredients. removed.json lists removed ingredients and categories, whose
 * old addresses redirect.
 *
 * Files are bundled through static imports so they are always included in serverless builds.
 */
export const catalogSource: CatalogSource = {
  categories,
  aliases,
  removed,
  productFiles: [
    { file: "cosmetics.json", data: cosmetics },
    { file: "essential-oils.json", data: essentialOils },
    { file: "herbal-extracts.json", data: herbalExtracts },
    { file: "nutraceuticals.json", data: nutraceuticals },
    { file: "vitamins.json", data: vitamins },
    { file: "minerals.json", data: minerals },
  ],
};
