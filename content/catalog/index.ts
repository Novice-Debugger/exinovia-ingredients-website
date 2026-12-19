import type { CatalogSource } from "@/lib/catalog/catalog";
import categories from "./categories.json";
import cosmetics from "./products/cosmetics.json";
import essentialOils from "./products/essential-oils.json";
import herbalExtracts from "./products/herbal-extracts.json";
import minerals from "./products/minerals.json";
import nutraceuticals from "./products/nutraceuticals.json";
import vitamins from "./products/vitamins.json";

/**
 * Registry of catalog data files. The product files are generated from the founder's ingredient
 * master workbook by `npm run catalog:import` (one file per category); edit the workbook, not the
 * JSON. A test fails if a file in `products/` is not registered here.
 *
 * Files are bundled through static imports so they are always included in serverless builds.
 */
export const catalogSource: CatalogSource = {
  categories,
  productFiles: [
    { file: "cosmetics.json", data: cosmetics },
    { file: "essential-oils.json", data: essentialOils },
    { file: "herbal-extracts.json", data: herbalExtracts },
    { file: "nutraceuticals.json", data: nutraceuticals },
    { file: "vitamins.json", data: vitamins },
    { file: "minerals.json", data: minerals },
  ],
};
