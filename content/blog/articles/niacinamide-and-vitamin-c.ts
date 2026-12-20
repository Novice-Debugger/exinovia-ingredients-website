import type { Article } from "../types";

export const article = {
  slug: "niacinamide-and-vitamin-c",
  title: "Niacinamide and vitamin C: can you use them together?",
  excerpt: "What the old myth gets wrong, and how formulators pair them at the right pH.",
  category: "ingredient-profiles",
  topic: "Niacinamide",
  readMinutes: 4,
  updated: "2026-12-06",
  image: "/images/blog/niacinamide-and-vitamin-c.webp",
  imageAlt: "Two dropper bottles of serum side by side with citrus slices and white powder",
  sourceIngredient: "niacinamide-vitamin-b3",
  quickReference: [
    { label: "L-ascorbic acid pH", value: "Typically below 3.5" },
    { label: "Niacinamide pH", value: "Around 5–7" },
    { label: "Common approach", value: "Separate products, or a vitamin C derivative" },
    { label: "Watch for", value: "Yellowing and pH drift in stability tests" },
  ],
  intro:
    "Few ingredient questions come up as often as whether niacinamide and vitamin C can share a formula. The short answer is yes, with care over pH and the form of vitamin C you choose. This guide explains where the concern came from and how formulators handle the pairing.",
  sections: [
    {
      id: "where-the-myth-came-from",
      heading: "Where the myth came from",
      paragraphs: [
        "The concern traces back to older studies of niacinamide and ascorbic acid in solution. Under heat, the two can form a yellow complex, and at low pH niacinamide can slowly hydrolyse to nicotinic acid.",
        "Those conditions are harsher than a typical cosmetic product at room temperature. The practical issue today is less about the two ingredients reacting and more about the different pH each one prefers.",
      ],
    },
    {
      id: "the-ph-question",
      heading: "The pH question",
      paragraphs: [
        "[L-ascorbic acid](ingredient:ascorbic-acid-vitamin-c) is commonly formulated below pH 3.5, where it is most stable in water-based products. [Niacinamide](ingredient:niacinamide-vitamin-b3) is most stable at around pH 5–7.",
        "Putting both in one product at pH 3 means niacinamide sits outside its comfortable range. Putting both at pH 6 means L-ascorbic acid oxidises faster. Neither is ideal for a long shelf life.",
      ],
    },
    {
      id: "how-formulators-pair-them",
      heading: "How formulators pair them",
      paragraphs: [
        "The simplest route is to keep them in separate products, such as a vitamin C serum and a niacinamide moisturiser, used one after the other.",
        "When both need to be in one product, many formulators choose a vitamin C derivative that works nearer niacinamide's pH range. [Ethyl ascorbic acid](ingredient:ethyl-ascorbic-acid) is one commonly used option.",
      ],
      bullets: [
        "Separate products: each ingredient at its preferred pH",
        "One product: use a vitamin C derivative suited to a higher pH",
        "Anhydrous systems: another route some formulators use for L-ascorbic acid",
      ],
    },
    {
      id: "stability-testing",
      heading: "Stability testing",
      paragraphs: [
        "Whichever route you take, run stability tests at room and elevated temperature. Track colour, odour, pH and, where possible, active content over time.",
        "Yellowing or a falling pH are early signs that the system needs adjusting. Packaging that limits air and light exposure also helps vitamin C products.",
      ],
    },
    {
      id: "what-to-check-before-you-buy",
      heading: "What to check before you buy",
      paragraphs: [
        "For niacinamide, check assay and residual nicotinic acid. For vitamin C and its derivatives, check assay, appearance and colour, as discolouration can indicate oxidation.",
        "Exinovia shares the product specification with your quotation, and trial quantities are available from 1 kg for feasible ingredients.",
      ],
    },
  ],
  sources: [
    {
      title: "Formulating with niacinamide and vitamin C",
      publisher: "UL Prospector Knowledge Center",
      url: "https://knowledge.ulprospector.com/",
    },
    {
      title: "Niacinamide PC formulation guidelines",
      publisher: "dsm-firmenich",
      url: "https://www.dsm-firmenich.com/",
    },
    {
      title: "Formulating with vitamin C and niacinamide",
      publisher: "Formula Botanica",
      url: "https://formulabotanica.com/",
    },
    {
      title: "CosIng: cosmetic ingredient database",
      publisher: "European Commission",
      url: "https://ec.europa.eu/growth/tools-databases/cosing/",
    },
  ],
  mentioned: [
    "niacinamide-vitamin-b3",
    "ascorbic-acid-vitamin-c",
    "ethyl-ascorbic-acid",
    "hyaluronic-acid-non-animal",
  ],
} satisfies Article;
