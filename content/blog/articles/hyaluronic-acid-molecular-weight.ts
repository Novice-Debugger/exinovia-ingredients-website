import type { Article } from "../types";

export const article = {
  slug: "hyaluronic-acid-molecular-weight",
  title: "Formulating with hyaluronic acid: molecular weight explained",
  excerpt: "Low, medium and high molecular weight, and where each one fits.",
  category: "ingredient-profiles",
  topic: "Sodium hyaluronate",
  readMinutes: 6,
  updated: "2026-11-30",
  image: "/images/blog/hyaluronic-acid-molecular-weight.webp",
  imageAlt: "A clear hyaluronic acid gel stretching from a glass rod into a beaker",
  sourceIngredient: "hyaluronic-acid-non-animal",
  quickReference: [
    { label: "Typical usage", value: "0.1–1%, often 0.1–0.5% for high molecular weight" },
    { label: "Target pH", value: "Around 5–7" },
    { label: "Phase", value: "Water phase" },
    { label: "How to add", value: "Sprinkle into water with stirring, or pre-wet in glycerine" },
    { label: "Key spec check", value: "Molecular weight range and assay" },
  ],
  intro:
    "Hyaluronic acid, usually supplied as its sodium salt, sodium hyaluronate, is a staple humectant in skin care. The grade you choose, and especially its molecular weight, changes how it feels and behaves in a formula. This guide explains the main grades and how to work with [hyaluronic acid](ingredient:hyaluronic-acid-non-animal).",
  sections: [
    {
      id: "what-is-hyaluronic-acid",
      heading: "What is hyaluronic acid?",
      paragraphs: [
        "Hyaluronic acid is a polysaccharide made of repeating sugar units. Cosmetic grades are commonly produced by fermentation and supplied as sodium hyaluronate powder.",
        "It binds large amounts of water, which is why formulators use it as a humectant in serums, creams, masks and eye products.",
      ],
    },
    {
      id: "molecular-weight-grades",
      heading: "Molecular weight grades",
      paragraphs: [
        "Grades are described by their molecular weight, measured in kilodaltons (kDa). Exact cut-offs vary between producers, so always check the range on the specification.",
      ],
      bullets: [
        "High molecular weight: commonly above 1,000 kDa",
        "Medium molecular weight: commonly around 100–1,000 kDa",
        "Low molecular weight: commonly below 100 kDa",
        "Very low or hydrolysed grades: often below 10 kDa",
      ],
    },
    {
      id: "where-each-grade-fits",
      heading: "Where each grade fits",
      paragraphs: [
        "High molecular weight grades build viscosity and give a smooth, film-forming feel on the skin surface. They are commonly used in gels and serums where texture matters.",
        "Lower molecular weight grades add little viscosity and feel lighter. Many formulators blend two or three grades to balance texture and skin feel, and multi-weight blends are a common marketing point.",
      ],
    },
    {
      id: "usage-levels-and-ph",
      heading: "Usage levels and pH",
      paragraphs: [
        "Typical levels are 0.1–1%. High molecular weight grades are often used at 0.1–0.5%, as higher levels can feel tacky or stringy.",
        "Sodium hyaluronate is most stable at around pH 5–7. Strong acids, strong alkalis, prolonged heat and some actives can break the chains down, which shows up as a drop in viscosity.",
      ],
    },
    {
      id: "hydrating-and-processing",
      heading: "Hydrating and processing",
      paragraphs: [
        "Sprinkle the powder slowly onto the water phase with steady stirring, then allow time to hydrate fully. Pre-wetting it in [glycerine](ingredient:glycerine) helps prevent lumps.",
        "Avoid very high shear for long periods, as it can reduce molecular weight. Electrolytes can lower viscosity, so add salts and ionic actives carefully and check the result.",
        "It pairs well with other humectants and actives such as [niacinamide](ingredient:niacinamide-vitamin-b3) and [panthenol](ingredient:d-panthenol-liquid).",
      ],
    },
    {
      id: "what-to-check-in-the-specification",
      heading: "What to check in the specification",
      paragraphs: [
        "Check the molecular weight range or intrinsic viscosity first, as this defines the grade. Then look at assay, pH of a test solution, loss on drying, protein content and microbiological limits.",
        "Confirm whether the INCI name on the specification is Hyaluronic Acid or Sodium Hyaluronate so your label matches. Exinovia shares the product specification with your quotation.",
      ],
    },
  ],
  sources: [
    {
      title: "Formulating with hyaluronic acid",
      publisher: "UL Prospector Knowledge Center",
      url: "https://knowledge.ulprospector.com/",
    },
    {
      title: "Hyaluronic acid and sodium hyaluronate safety assessment",
      publisher: "Cosmetic Ingredient Review (CIR)",
      url: "https://www.cir-safety.org/",
    },
    {
      title: "CosIng: cosmetic ingredient database",
      publisher: "European Commission",
      url: "https://ec.europa.eu/growth/tools-databases/cosing/",
    },
    {
      title: "Formulating with hyaluronic acid",
      publisher: "Formula Botanica",
      url: "https://formulabotanica.com/",
    },
  ],
  mentioned: [
    "hyaluronic-acid-non-animal",
    "glycerine",
    "niacinamide-vitamin-b3",
    "d-panthenol-liquid",
  ],
} satisfies Article;
