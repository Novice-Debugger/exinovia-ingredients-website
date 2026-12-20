import type { Article } from "../types";

export const article = {
  slug: "tea-tree-oil-in-skin-care",
  title: "Tea tree oil in skin care: usage levels and safe handling",
  excerpt: "Typical levels, solubilising essential oils and storage tips.",
  category: "ingredient-profiles",
  topic: "Tea tree oil",
  readMinutes: 5,
  updated: "2026-11-21",
  image: "/images/blog/tea-tree-oil-in-skin-care.webp",
  imageAlt: "An amber dropper bottle of tea tree oil beside fresh green tea tree leaves",
  sourceIngredient: "tea-tree-oil",
  quickReference: [
    { label: "Typical usage", value: "Commonly 0.5–1% leave-on; higher in some rinse-off" },
    { label: "Phase", value: "Oil phase, or solubilised into water-based products" },
    { label: "When to add", value: "During cool-down, below 40°C" },
    { label: "Storage", value: "Cool, dark, tightly closed, minimal headspace" },
    { label: "Key spec check", value: "Terpinen-4-ol and 1,8-cineole (ISO 4730)" },
  ],
  intro:
    "Tea tree oil is one of the best-known essential oils in skin and hair care. It is easy to work with, but it needs care over usage level, solubilising and storage. This guide covers the practical points for formulators using [tea tree oil](ingredient:tea-tree-oil).",
  sections: [
    {
      id: "what-is-tea-tree-oil",
      heading: "What is tea tree oil?",
      paragraphs: [
        "Tea tree oil is the essential oil steam-distilled from the leaves of Melaleuca alternifolia. Its INCI name is Melaleuca Alternifolia (Tea Tree) Leaf Oil.",
        "Its main constituent is terpinen-4-ol. The international standard ISO 4730 sets ranges for this and other constituents, including 1,8-cineole.",
        "It is commonly used in face washes, spot gels, toners, shampoos, scalp care and foot care products.",
      ],
    },
    {
      id: "typical-usage-levels",
      heading: "Typical usage levels",
      paragraphs: [
        "In leave-on face care, tea tree oil is commonly used at around 0.5–1%. Some rinse-off and targeted products use higher levels, up to around 5%.",
        "As with any essential oil, more is not always better. Test skin feel, odour strength and tolerance in your own base, and check the limits that apply in your market.",
      ],
    },
    {
      id: "solubilising-essential-oils",
      heading: "Solubilising essential oils",
      paragraphs: [
        "Tea tree oil does not dissolve in water. In clear gels, toners and washes, it needs a solubiliser such as [polysorbate 20](ingredient:polysorbate-20-60-80) or [PEG-40 hydrogenated castor oil](ingredient:peg-40-hydrogenated-castor-oil).",
        "Mix the oil with the solubiliser first, then add the blend to the water phase with stirring. A starting ratio of 1 part oil to 3–5 parts solubiliser is common, but the right ratio depends on the base, so test for clarity.",
        "In emulsions and surfactant systems, the oil can usually be added directly during cool-down.",
      ],
    },
    {
      id: "safe-handling-and-storage",
      heading: "Safe handling and storage",
      paragraphs: [
        "Tea tree oil oxidises when exposed to air, light and heat. Oxidised oil is commonly reported to be more likely to cause skin sensitisation, so storage matters.",
      ],
      bullets: [
        "Store in tightly closed, full containers to limit headspace",
        "Keep cool and away from light",
        "Consider adding an antioxidant to finished products",
        "Use opened stock promptly and record opening dates",
      ],
    },
    {
      id: "labelling-and-allergens",
      heading: "Labelling and allergens",
      paragraphs: [
        "Tea tree oil contains constituents such as limonene and linalool that are listed fragrance allergens in some markets. Check whether they need to be declared on your label at your usage level.",
        "Blends with other oils, such as [lavender oil](ingredient:lavender-oil), add their own allergens, so calculate the totals for the finished product.",
      ],
    },
    {
      id: "what-to-check-in-the-specification",
      heading: "What to check in the specification",
      paragraphs: [
        "Check terpinen-4-ol and 1,8-cineole against ISO 4730, along with relative density, refractive index and optical rotation. Appearance and odour should be checked at goods-in.",
        "Exinovia shares the product specification with your quotation, and trial quantities are available from 1 kg for feasible ingredients.",
      ],
    },
  ],
  sources: [
    {
      title: "ISO 4730: Essential oil of Melaleuca, terpinen-4-ol type (tea tree oil)",
      publisher: "International Organization for Standardization (ISO)",
      url: "https://www.iso.org/",
    },
    {
      title: "Scientific Committee on Consumer Safety (SCCS) opinions",
      publisher: "European Commission",
      url: "https://health.ec.europa.eu/scientific-committees/scientific-committee-consumer-safety-sccs_en",
    },
    {
      title: "IFRA Standards",
      publisher: "International Fragrance Association (IFRA)",
      url: "https://ifrafragrance.org/",
    },
    {
      title: "Australian Tea Tree Industry Association",
      publisher: "ATTIA",
      url: "https://www.teatree.org.au/",
    },
  ],
  mentioned: [
    "tea-tree-oil",
    "polysorbate-20-60-80",
    "peg-40-hydrogenated-castor-oil",
    "lavender-oil",
  ],
} satisfies Article;
