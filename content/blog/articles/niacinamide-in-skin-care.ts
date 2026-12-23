import type { Article } from "../types";

export const article = {
  slug: "niacinamide-in-skin-care",
  title: "Niacinamide in skin care: usage levels, pH and formulation tips",
  excerpt: "How much niacinamide to use, which phase to add it to and how to keep it stable.",
  category: "ingredient-profiles",
  topic: "Niacinamide",
  readMinutes: 6,
  updated: "2026-12-15",
  image: "/images/blog/niacinamide-in-skin-care.webp",
  imageAlt: "White niacinamide powder on a laboratory spatula beside a glass serum bottle",
  sourceIngredient: "niacinamide-vitamin-b3",
  quickReference: [
    { label: "Typical usage", value: "2–5% (up to 10% in targeted serums)" },
    { label: "Target pH", value: "Around 6" },
    { label: "Phase", value: "Water phase (insoluble in oils)" },
    { label: "When to add", value: "Commonly during cool-down, below 40°C" },
    { label: "Key spec check", value: "Assay and residual nicotinic acid" },
  ],
  intro:
    "Niacinamide (vitamin B3) is one of the most widely used actives in skin care. It is stable, water-soluble and easy to formulate, which makes it a favourite for serums, creams and toners. This guide covers usage levels, pH, processing and what to check before you buy [cosmetic-grade niacinamide](ingredient:niacinamide-vitamin-b3).",
  sections: [
    {
      id: "what-is-niacinamide",
      heading: "What is niacinamide?",
      paragraphs: [
        "Niacinamide, also called nicotinamide, is the amide form of vitamin B3. It is supplied as a white crystalline powder with the INCI name Niacinamide.",
        "It dissolves readily in water and is practically insoluble in oils. It is also tolerant of light, oxygen and moderate heat, which is one reason it appears in so many product types.",
        "Formulators use it in serums, moisturisers, toners, sheet-mask essences and body care. It sits comfortably alongside most common cosmetic ingredients.",
      ],
    },
    {
      id: "typical-usage-levels",
      heading: "Typical usage levels",
      paragraphs: [
        "Most leave-on products use niacinamide at 2–5%. This range is the one most often reported in technical literature and supplier guidance.",
        "Some targeted serums go up to 10%. Higher levels are a formulation choice rather than a requirement, so test skin feel and tolerance in your own base before you commit to a level.",
      ],
      bullets: [
        "Toners and essences: commonly 2–4%",
        "Creams and lotions: commonly 2–5%",
        "Targeted serums: up to 10%",
      ],
    },
    {
      id: "choosing-the-right-ph",
      heading: "Choosing the right pH",
      paragraphs: [
        "Niacinamide is most stable at a pH of around 5–7, and many formulators aim for about 6. A 5% solution in water is typically close to neutral.",
        "At low pH, especially combined with heat, niacinamide can slowly hydrolyse to nicotinic acid. Keeping the finished product near pH 6 limits this and keeps the formula consistent over its shelf life.",
        "Measure pH after all ingredients are added, as other actives and preservatives can shift it.",
      ],
    },
    {
      id: "adding-niacinamide-to-a-formulation",
      heading: "Adding niacinamide to a formulation",
      paragraphs: [
        "Add niacinamide to the water phase. It dissolves quickly with gentle stirring and does not need heat to go into solution.",
        "It tolerates moderate heat, but many formulators add it during cool-down, below 40°C, to keep heat exposure short. Pre-dissolving it in a portion of the water makes it easier to add late in the process.",
        "In emulsions, check that the level used does not affect viscosity or emulsion stability. A short stability test at elevated temperature is a sensible check.",
      ],
    },
    {
      id: "pairing-with-other-actives",
      heading: "Pairing with other actives",
      paragraphs: [
        "Niacinamide is commonly combined with humectants and soothing ingredients. Typical partners include [sodium hyaluronate](ingredient:hyaluronic-acid-non-animal), [panthenol](ingredient:d-panthenol-liquid) and zinc PCA.",
        "Pairing with very low-pH actives such as L-ascorbic acid needs more care, because the two prefer different pH ranges. Many formulators keep them in separate products or use a vitamin C derivative that works nearer pH 5–6.",
      ],
    },
    {
      id: "what-to-check-in-the-specification",
      heading: "What to check in the specification",
      paragraphs: [
        "Start with assay, which is commonly specified at 98.5% or higher. Then look at residual nicotinic acid, as this is the main impurity buyers watch for in cosmetic grades.",
        "Also check loss on drying, heavy metals, appearance and the solubility or clarity of a test solution. Match the grade to your market and product type.",
        "Exinovia shares the product specification with your quotation, and trial quantities are available from 1 kg for feasible ingredients.",
      ],
    },
  ],
  sources: [
    {
      title: "Formulating with niacinamide",
      publisher: "UL Prospector Knowledge Center",
      url: "https://knowledge.ulprospector.com/",
    },
    {
      title: "Niacinamide PC formulation guidelines",
      publisher: "dsm-firmenich",
      url: "https://www.dsm-firmenich.com/",
    },
    {
      title: "Niacinamide: the formulator’s guide to vitamin B3",
      publisher: "Formula Botanica",
      url: "https://formulabotanica.com/",
    },
    {
      title: "Niacinamide fact sheet for cosmetics",
      publisher: "GDCh (German Chemical Society)",
      url: "https://www.gdch.de/",
    },
  ],
  mentioned: ["niacinamide-vitamin-b3", "hyaluronic-acid-non-animal", "d-panthenol-liquid"],
} satisfies Article;
