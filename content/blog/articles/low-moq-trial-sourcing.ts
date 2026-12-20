import type { Article } from "../types";

export const article = {
  slug: "low-moq-trial-sourcing",
  title: "Low MOQ sourcing: how to trial ingredients before you scale",
  excerpt: "Why starting with 1 kg trials reduces risk for new formulations.",
  category: "buying-guides",
  topic: "All ingredients",
  readMinutes: 4,
  updated: "2026-11-24",
  image: "/images/blog/low-moq-trial-sourcing.webp",
  imageAlt: "Small labelled ingredient pouches lined up on a laboratory bench",
  intro:
    "Committing to a large order before you have tested an ingredient is one of the most common and costly mistakes in product development. Trial quantities let you prove an ingredient in your own formula first. This guide explains how to plan a low minimum order quantity (MOQ) trial and what to check before you scale.",
  sections: [
    {
      id: "why-trial-first",
      heading: "Why trial first",
      paragraphs: [
        "Every formula is different. An ingredient that works well in one base can change colour, viscosity or odour in another.",
        "A small trial lets you find these issues on the bench, not in a full production batch. It also lets you compare two grades side by side before you commit.",
      ],
    },
    {
      id: "what-a-1-kg-trial-covers",
      heading: "What a 1 kg trial covers",
      paragraphs: [
        "For most actives and botanicals, 1 kg is enough for lab batches, stability samples and a small pilot run. At typical usage levels, a kilogram of [niacinamide](ingredient:niacinamide-vitamin-b3) or [hyaluronic acid](ingredient:hyaluronic-acid-non-animal) goes a long way.",
        "Exinovia offers quantities from 1 kg for feasible ingredients, so you can test before you scale.",
      ],
    },
    {
      id: "planning-the-trial",
      heading: "Planning the trial",
      paragraphs: [
        "Decide what you need to learn before you order. Write down the tests you will run and what result would make you move forward.",
      ],
      bullets: [
        "Compatibility with your base and other actives",
        "Appearance, colour and odour over time",
        "pH and viscosity stability at room and elevated temperature",
        "Processing: solubility, order of addition and mixing time",
        "Sensory feedback on the finished product",
      ],
    },
    {
      id: "documents-to-request",
      heading: "Documents to request",
      paragraphs: [
        "Ask for the specification, a certificate of analysis for the batch and a safety data sheet. Keep them with your trial records.",
        "If you are working with botanicals such as [ashwagandha extract](ingredient:ashwagandha-extract) or [tea tree oil](ingredient:tea-tree-oil), note the marker or key constituent values so you can compare them with later batches.",
      ],
    },
    {
      id: "moving-from-trial-to-scale",
      heading: "Moving from trial to scale",
      paragraphs: [
        "Once the trial passes, confirm that the commercial grade matches the specification you tested. Check that the INCI name, assay and key limits are the same.",
        "Plan your first production order around your stability results and launch timeline. Exinovia shares the product specification with your quotation, so you can confirm the match before you scale.",
      ],
    },
  ],
  sources: [
    {
      title: "Regulation (EC) No 1223/2009 on cosmetic products",
      publisher: "EUR-Lex, European Union",
      url: "https://eur-lex.europa.eu/eli/reg/2009/1223/oj",
    },
    {
      title: "Guidelines and resources for the cosmetics industry",
      publisher: "Cosmetics Europe",
      url: "https://cosmeticseurope.eu/",
    },
    {
      title: "Formulation and stability testing articles",
      publisher: "UL Prospector Knowledge Center",
      url: "https://knowledge.ulprospector.com/",
    },
  ],
  mentioned: [
    "niacinamide-vitamin-b3",
    "hyaluronic-acid-non-animal",
    "ashwagandha-extract",
    "tea-tree-oil",
  ],
} satisfies Article;
