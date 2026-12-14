import type { CatalogSource } from "@/lib/catalog/catalog";
import attributes from "./attributes.json";
import categories from "./categories.json";
import acidsAlkalisSalts from "./products/acids-alkalis-salts.json";
import buttersWaxes from "./products/butters-waxes.json";
import carrierOils from "./products/carrier-oils.json";
import claysEarths from "./products/clays-earths.json";
import emollientsHumectants from "./products/emollients-humectants.json";
import emulsifiersConditioners from "./products/emulsifiers-conditioners.json";
import essentialOils from "./products/essential-oils.json";
import exfoliants from "./products/exfoliants.json";
import herbalExtracts from "./products/herbal-extracts.json";
import labSupplies from "./products/lab-supplies.json";
import minerals from "./products/minerals.json";
import mintAromaChemicals from "./products/mint-aroma-chemicals.json";
import preservativesAntioxidants from "./products/preservatives-antioxidants.json";
import readyBases from "./products/ready-bases.json";
import skinHairActives from "./products/skin-hair-actives.json";
import solvents from "./products/solvents.json";
import spiceOilsOleoresins from "./products/spice-oils-oleoresins.json";
import standardisedActives from "./products/standardised-actives.json";
import surfactants from "./products/surfactants.json";
import thickenersGums from "./products/thickeners-gums.json";
import uvFiltersPigments from "./products/uv-filters-pigments.json";
import vitamins from "./products/vitamins.json";

/**
 * Registry of catalog data files. When you add a new file to `products/`, import it here
 * (a test fails if a file in `products/` is not registered).
 *
 * Files are bundled through static imports so they are always included in serverless builds.
 */
export const catalogSource: CatalogSource = {
  attributes,
  categories,
  productFiles: [
    { file: "skin-hair-actives.json", data: skinHairActives },
    { file: "emulsifiers-conditioners.json", data: emulsifiersConditioners },
    { file: "surfactants.json", data: surfactants },
    { file: "preservatives-antioxidants.json", data: preservativesAntioxidants },
    { file: "thickeners-gums.json", data: thickenersGums },
    { file: "emollients-humectants.json", data: emollientsHumectants },
    { file: "carrier-oils.json", data: carrierOils },
    { file: "butters-waxes.json", data: buttersWaxes },
    { file: "uv-filters-pigments.json", data: uvFiltersPigments },
    { file: "exfoliants.json", data: exfoliants },
    { file: "acids-alkalis-salts.json", data: acidsAlkalisSalts },
    { file: "solvents.json", data: solvents },
    { file: "ready-bases.json", data: readyBases },
    { file: "lab-supplies.json", data: labSupplies },
    { file: "essential-oils.json", data: essentialOils },
    { file: "mint-aroma-chemicals.json", data: mintAromaChemicals },
    { file: "spice-oils-oleoresins.json", data: spiceOilsOleoresins },
    { file: "herbal-extracts.json", data: herbalExtracts },
    { file: "standardised-actives.json", data: standardisedActives },
    { file: "vitamins.json", data: vitamins },
    { file: "minerals.json", data: minerals },
    { file: "clays-earths.json", data: claysEarths },
  ],
};
