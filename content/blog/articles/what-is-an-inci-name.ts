import type { Article } from "../types";

export const article = {
  slug: "what-is-an-inci-name",
  title: "What is an INCI name and why it matters when you buy",
  excerpt:
    "How INCI names differ from trade and chemical names, and why matching them helps you buy the right material.",
  category: "ingredient-basics",
  topic: "All ingredients",
  readMinutes: 4,
  updated: "2026-12-09",
  image: "/images/blog/what-is-an-inci-name.webp",
  imageAlt: "Close-up of an ingredient list printed on the back of a cosmetic bottle",
  quickReference: [
    { label: "Stands for", value: "International Nomenclature of Cosmetic Ingredients" },
    { label: "Names assigned by", value: "PCPC International Nomenclature Committee" },
    { label: "EU reference", value: "CosIng database" },
    { label: "Used for", value: "Cosmetic ingredient lists and documentation" },
  ],
  intro:
    "Every cosmetic ingredient list you read is written in INCI names. For buyers and formulators, the INCI name is also the simplest way to make sure everyone is talking about the same material. This guide explains what INCI names are and how to use them when you source ingredients.",
  sections: [
    {
      id: "what-inci-means",
      heading: "What INCI means",
      paragraphs: [
        "INCI stands for International Nomenclature of Cosmetic Ingredients. It is a standardised naming system, so one ingredient has one name on labels in many markets.",
        "Names are assigned by the International Nomenclature Committee of the Personal Care Products Council (PCPC). In the EU, the CosIng database lists INCI names alongside their regulatory status.",
      ],
    },
    {
      id: "inci-trade-and-chemical-names",
      heading: "INCI, trade and chemical names",
      paragraphs: [
        "A single material can have several names. Trade names are chosen by companies, chemical names describe the molecule and CAS numbers identify the substance in chemical registers.",
        "The INCI name sits alongside these. For example, the product sold as [glycerine](ingredient:glycerine) has the INCI name Glycerin, and [niacinamide](ingredient:niacinamide-vitamin-b3) keeps the same name in INCI and everyday use.",
      ],
      bullets: [
        "Trade name: brand-specific, may differ between companies",
        "Chemical name and CAS number: identify the substance itself",
        "INCI name: used on cosmetic labels and in formulation documents",
      ],
    },
    {
      id: "same-inci-different-grades",
      heading: "Same INCI, different grades",
      paragraphs: [
        "An INCI name tells you what the material is, not how good it is. Two offers with the same INCI name can differ in assay, impurities, molecular weight or carrier.",
        "Hyaluronic acid is a good example. [Hyaluronic acid](ingredient:hyaluronic-acid-non-animal) grades share related INCI names but vary widely in molecular weight, which changes how they behave in a formula. Always compare the specification, not just the name.",
      ],
    },
    {
      id: "botanical-inci-names",
      heading: "Botanical INCI names",
      paragraphs: [
        "Botanical INCI names usually give the Latin genus and species, a common name in brackets and the plant part and preparation. [Tea tree oil](ingredient:tea-tree-oil), for example, is Melaleuca Alternifolia (Tea Tree) Leaf Oil.",
        "The plant part and the type of preparation, such as extract, oil or juice, matter. A leaf extract and a root extract of the same plant are different ingredients with different INCI names.",
      ],
    },
    {
      id: "using-inci-names-when-you-buy",
      heading: "Using INCI names when you buy",
      paragraphs: [
        "Put the INCI name, and the CAS number where one exists, in every enquiry. It avoids confusion caused by trade names and local names.",
        "Check that the INCI name on the specification matches the one on your product label. Exinovia shares the product specification with your quotation, including the INCI name, so you can confirm the match before you order.",
      ],
    },
  ],
  sources: [
    {
      title: "INCI and the International Nomenclature Committee",
      publisher: "Personal Care Products Council (PCPC)",
      url: "https://www.personalcarecouncil.org/",
    },
    {
      title: "CosIng: cosmetic ingredient database",
      publisher: "European Commission",
      url: "https://ec.europa.eu/growth/tools-databases/cosing/",
    },
    {
      title: "Cosmetic ingredients and labelling",
      publisher: "Cosmetics Europe",
      url: "https://cosmeticseurope.eu/",
    },
  ],
  mentioned: ["glycerine", "niacinamide-vitamin-b3", "hyaluronic-acid-non-animal", "tea-tree-oil"],
} satisfies Article;
