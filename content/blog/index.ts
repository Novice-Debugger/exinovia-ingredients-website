import type { Article } from "./types";
import { article as niacinamideInSkinCare } from "./articles/niacinamide-in-skin-care";
import { article as readingASpecificationSheet } from "./articles/reading-a-specification-sheet";
import { article as whatIsAnInciName } from "./articles/what-is-an-inci-name";
import { article as niacinamideAndVitaminC } from "./articles/niacinamide-and-vitamin-c";
import { article as herbalExtractVsEssentialOil } from "./articles/herbal-extract-vs-essential-oil";
import { article as hyaluronicAcidMolecularWeight } from "./articles/hyaluronic-acid-molecular-weight";
import { article as ashwagandhaInSupplements } from "./articles/ashwagandha-in-supplements";
import { article as lowMoqTrialSourcing } from "./articles/low-moq-trial-sourcing";
import { article as teaTreeOilInSkinCare } from "./articles/tea-tree-oil-in-skin-care";

export { articleCategories } from "./types";
export type { Article, ArticleCategory } from "./types";

/** All articles, newest first. */
export const articles: Article[] = [
  niacinamideInSkinCare,
  readingASpecificationSheet,
  whatIsAnInciName,
  niacinamideAndVitaminC,
  herbalExtractVsEssentialOil,
  hyaluronicAcidMolecularWeight,
  ashwagandhaInSupplements,
  lowMoqTrialSourcing,
  teaTreeOilInSkinCare,
];
