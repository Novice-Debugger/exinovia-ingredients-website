import type { Article } from "../types";

export const article = {
  slug: "reading-a-specification-sheet",
  title: "How to read a raw material specification sheet",
  excerpt: "Assay, impurities, loss on drying and heavy metals, and why each line matters.",
  category: "buying-guides",
  topic: "All ingredients",
  readMinutes: 5,
  updated: "2026-12-12",
  image: "/images/blog/reading-a-specification-sheet.webp",
  imageAlt: "A printed raw material specification sheet on a desk next to a sample jar",
  quickReference: [
    { label: "Specification", value: "The agreed limits a material must meet" },
    { label: "Certificate of analysis", value: "Test results for one specific batch" },
    { label: "Safety data sheet", value: "Hazards, handling and storage information" },
  ],
  intro:
    "A specification sheet tells you what a raw material is and the limits it must meet. Reading it properly helps you compare offers fairly, avoid surprises in production and brief your quality team. This guide walks through the lines you will see most often.",
  sections: [
    {
      id: "specification-coa-and-sds",
      heading: "Specification, CoA and SDS",
      paragraphs: [
        "The specification sets out the tests and acceptance limits for a material. It applies to every batch of that grade.",
        "A certificate of analysis (CoA) reports the actual results for one batch against those limits. A safety data sheet (SDS) covers hazards, handling, storage and transport rather than quality.",
        "Ask for all three when you evaluate a new ingredient. Each answers a different question.",
      ],
    },
    {
      id: "identity-and-appearance",
      heading: "Identity and appearance",
      paragraphs: [
        "The first lines usually confirm what the material is: name, INCI or chemical name, CAS number and an identification test such as IR or HPLC.",
        "Appearance, colour and odour follow. These look simple, but they are the quickest check at goods-in and often the first sign that something has changed.",
      ],
    },
    {
      id: "assay",
      heading: "Assay",
      paragraphs: [
        "Assay is the content of the active substance, usually as a percentage. For a pure material such as [niacinamide](ingredient:niacinamide-vitamin-b3) or [ascorbic acid](ingredient:ascorbic-acid-vitamin-c), it is commonly specified at 98.5% or higher.",
        "For botanical extracts, the assay is often a marker compound, such as withanolides in [ashwagandha extract](ingredient:ashwagandha-extract). Always note the test method, because HPLC and gravimetric methods can give different numbers for the same material.",
      ],
    },
    {
      id: "impurities-and-loss-on-drying",
      heading: "Impurities and loss on drying",
      paragraphs: [
        "Impurity limits cover related substances, residual solvents and degradation products. For niacinamide, buyers watch residual nicotinic acid; for many extracts, residual solvents matter most.",
        "Loss on drying or moisture content shows how much water or volatile matter is present. High moisture can affect flow, caking, stability and the true amount of active you are paying for.",
      ],
    },
    {
      id: "heavy-metals-and-microbiology",
      heading: "Heavy metals and microbiology",
      paragraphs: [
        "Heavy metal limits typically cover lead, arsenic, cadmium and mercury, either individually or as a total. Limits depend on the grade and the end use, so check them against the rules for your market.",
        "Microbiological limits, such as total aerobic count, yeast and mould and absence of specified pathogens, are especially important for botanicals and water-containing materials like [glycerine](ingredient:glycerine) solutions.",
      ],
    },
    {
      id: "comparing-offers",
      heading: "Comparing offers",
      paragraphs: [
        "When you compare two offers, line up the specifications side by side. A lower price sometimes reflects a lower assay, wider impurity limits or fewer tests.",
        "Check that test methods and units match before drawing conclusions. Exinovia shares the product specification with your quotation, so you can review it with your quality team before you order.",
      ],
    },
  ],
  sources: [
    {
      title: "United States Pharmacopeia",
      publisher: "USP",
      url: "https://www.usp.org/",
    },
    {
      title: "European Pharmacopoeia",
      publisher: "EDQM, Council of Europe",
      url: "https://www.edqm.eu/",
    },
    {
      title: "ICH quality guidelines (including Q3D elemental impurities)",
      publisher: "ICH",
      url: "https://www.ich.org/page/quality-guidelines",
    },
    {
      title: "Safety data sheets guidance",
      publisher: "European Chemicals Agency (ECHA)",
      url: "https://echa.europa.eu/",
    },
  ],
  mentioned: [
    "niacinamide-vitamin-b3",
    "ascorbic-acid-vitamin-c",
    "ashwagandha-extract",
    "glycerine",
  ],
} satisfies Article;
