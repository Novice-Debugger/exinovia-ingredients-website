import type { Article } from "../types";

export const article = {
  slug: "ashwagandha-in-supplements",
  title: "Ashwagandha in supplements: forms, standardisation and labelling",
  excerpt: "Root powder vs extract, withanolide content and what buyers ask for.",
  category: "industry-insights",
  topic: "Ashwagandha",
  readMinutes: 5,
  updated: "2026-11-27",
  image: "/images/blog/ashwagandha-in-supplements.webp",
  imageAlt: "Dried ashwagandha roots beside a bowl of fine beige powder",
  sourceIngredient: "ashwagandha-extract",
  quickReference: [
    { label: "Botanical name", value: "Withania somnifera" },
    { label: "Plant part", value: "Root, for most supplement grades" },
    { label: "Common forms", value: "Root powder and standardised extract" },
    { label: "Marker", value: "Withanolides, commonly 1.5–5% by HPLC" },
    { label: "Key spec check", value: "Withanolide content, test method and plant part" },
  ],
  intro:
    "Ashwagandha (Withania somnifera) is one of the most widely used botanicals in the supplement and Ayurvedic sectors. Buyers face a choice of forms and standardisation levels, and labelling rules differ between markets. This guide covers the points brand owners and buyers raise most often about [ashwagandha extract](ingredient:ashwagandha-extract).",
  sections: [
    {
      id: "root-powder-vs-extract",
      heading: "Root powder vs extract",
      paragraphs: [
        "Root powder is the dried, milled root. It is simple and traditional, but the content of marker compounds is relatively low and varies with the raw material.",
        "Extracts are made by extracting the root with water, alcohol or a mix of the two, then drying. They allow a smaller dose per serving and are usually standardised to a defined withanolide content.",
      ],
    },
    {
      id: "withanolide-standardisation",
      heading: "Withanolide standardisation",
      paragraphs: [
        "Withanolides are the marker compounds most often used to standardise ashwagandha. Extracts are commonly offered at 1.5%, 2.5%, 5% or higher.",
        "The test method matters. Gravimetric methods can report higher figures than HPLC for the same material, so a 5% figure is only comparable if the method is the same. Ask for the method on every offer.",
      ],
    },
    {
      id: "what-buyers-ask-for",
      heading: "What buyers ask for",
      paragraphs: [
        "Beyond withanolide content, buyers commonly ask for confirmation of the plant part, the extraction solvent and the drug-to-extract ratio. Plant part is particularly important, as some markets accept root-only material.",
      ],
      bullets: [
        "Withanolide content and test method (HPLC preferred)",
        "Plant part: root only, or root and other parts",
        "Extraction solvent and any carrier or excipient",
        "Heavy metals, pesticide residues and microbiology",
        "Loss on drying, particle size and bulk density for tableting",
      ],
    },
    {
      id: "formulation-formats",
      heading: "Formulation formats",
      paragraphs: [
        "Ashwagandha extract is commonly used in capsules, tablets, powders, gummies and drink mixes. Its taste is bitter, so flavour masking is often needed in powders and beverages.",
        "It is frequently combined with other botanicals such as [tulsi extract](ingredient:tulsi-extract-2-5) and [shilajit extract](ingredient:shilajit-extract) in Ayurvedic-style blends. Check flow and compressibility early if you plan to tablet.",
      ],
    },
    {
      id: "labelling-and-regulation",
      heading: "Labelling and regulation",
      paragraphs: [
        "In India, FSSAI regulations for health supplements and nutraceuticals apply, including rules on permitted ingredients, levels and labelling. Other markets have their own rules, and some have reviewed or restricted ashwagandha in food supplements.",
        "Label the botanical name, plant part and standardisation accurately. Check any claims with your regulatory adviser before launch, as claims rules are strict in most markets.",
        "Exinovia shares the product specification with your quotation, and trial quantities are available from 1 kg for feasible ingredients.",
      ],
    },
  ],
  sources: [
    {
      title: "Food Safety and Standards Authority of India",
      publisher: "FSSAI",
      url: "https://www.fssai.gov.in/",
    },
    {
      title: "Ashwagandha fact sheet for health professionals",
      publisher: "NIH Office of Dietary Supplements",
      url: "https://ods.od.nih.gov/factsheets/Ashwagandha-HealthProfessional/",
    },
    {
      title: "Dietary supplement standards",
      publisher: "United States Pharmacopeia (USP)",
      url: "https://www.usp.org/",
    },
  ],
  mentioned: ["ashwagandha-extract", "tulsi-extract-2-5", "shilajit-extract"],
} satisfies Article;
