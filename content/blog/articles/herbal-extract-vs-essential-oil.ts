import type { Article } from "../types";

export const article = {
  slug: "herbal-extract-vs-essential-oil",
  title: "Herbal extract vs essential oil: which does your formula need?",
  excerpt: "Two plant-derived ingredients that play very different roles in a formulation.",
  category: "ingredient-basics",
  topic: "Herbal extracts",
  readMinutes: 5,
  updated: "2026-12-03",
  image: "/images/blog/herbal-extract-vs-essential-oil.webp",
  imageAlt: "A bowl of dried herbal powder next to a small amber bottle of essential oil",
  quickReference: [
    { label: "Herbal extract", value: "Solvent extraction (water, alcohol, glycerine or CO₂)" },
    { label: "Essential oil", value: "Steam distillation, or cold pressing for citrus peels" },
    { label: "Solubility", value: "Extracts vary; essential oils are oil-soluble" },
    { label: "Typical role", value: "Extracts for actives; essential oils for scent" },
  ],
  intro:
    "Herbal extracts and essential oils both come from plants, but they are made differently and do different jobs. Choosing the right one depends on what you want it to do in the product. This guide sets out the main differences for formulators and buyers.",
  sections: [
    {
      id: "how-each-is-made",
      heading: "How each is made",
      paragraphs: [
        "A herbal extract is made by soaking plant material in a solvent such as water, alcohol, glycerine or supercritical CO₂, then concentrating or drying the result. It carries a broad range of plant compounds.",
        "An essential oil is the volatile, aromatic fraction of a plant. It is usually obtained by steam distillation, while citrus oils are typically cold-pressed from the peel.",
      ],
    },
    {
      id: "what-they-contain",
      heading: "What they contain",
      paragraphs: [
        "Extracts can contain polyphenols, flavonoids, saponins, alkaloids and other non-volatile compounds. Many are standardised to a marker, such as polyphenols in [green tea extract](ingredient:green-tea-extract-45-70-95-polyphenols).",
        "Essential oils are mostly terpenes and other small aromatic molecules. Their composition is usually described by a few key constituents, for example terpinen-4-ol in [tea tree oil](ingredient:tea-tree-oil).",
      ],
    },
    {
      id: "roles-in-a-formulation",
      heading: "Roles in a formulation",
      paragraphs: [
        "Formulators use extracts mainly as functional or marketing actives, and in supplements as the botanical ingredient itself. [Licorice extract](ingredient:licorice-extract) is commonly used in brightening skin care, for example.",
        "Essential oils are used mainly for fragrance, at low levels. Some, such as [lavender oil](ingredient:lavender-oil), are also chosen for their place in natural and aromatherapy-style positioning.",
      ],
    },
    {
      id: "handling-and-solubility",
      heading: "Handling and solubility",
      paragraphs: [
        "Extracts come as powders, liquids or soft extracts, and their solubility depends on the solvent used. Water-soluble powders suit gels and toners; oil-soluble extracts suit balms and emulsions.",
        "Essential oils are oil-soluble and need a solubiliser to go into clear water-based products. They are volatile and can oxidise, so store them cool, dark and tightly closed.",
      ],
    },
    {
      id: "regulatory-points",
      heading: "Regulatory points",
      paragraphs: [
        "Essential oils contain fragrance allergens, such as limonene and linalool, that may need to be declared on cosmetic labels in some markets. IFRA standards also set limits for many fragrance materials.",
        "Extracts used in supplements fall under food or supplement rules, such as FSSAI regulations in India. Check claims, permitted levels and labelling with your regulatory adviser.",
      ],
    },
    {
      id: "choosing-for-your-formula",
      heading: "Choosing for your formula",
      paragraphs: [
        "If you need a functional botanical ingredient with a defined marker, start with an extract. If you need scent or a natural fragrance profile, start with an essential oil.",
        "Many products use both. Exinovia shares the product specification with your quotation, so you can compare markers, constituents and solubility before you choose.",
      ],
    },
  ],
  sources: [
    {
      title: "IFRA Standards",
      publisher: "International Fragrance Association (IFRA)",
      url: "https://ifrafragrance.org/",
    },
    {
      title: "CosIng: cosmetic ingredient database",
      publisher: "European Commission",
      url: "https://ec.europa.eu/growth/tools-databases/cosing/",
    },
    {
      title: "Natural formulation resources",
      publisher: "Formula Botanica",
      url: "https://formulabotanica.com/",
    },
    {
      title: "Food Safety and Standards Authority of India",
      publisher: "FSSAI",
      url: "https://www.fssai.gov.in/",
    },
  ],
  mentioned: [
    "green-tea-extract-45-70-95-polyphenols",
    "licorice-extract",
    "tea-tree-oil",
    "lavender-oil",
  ],
} satisfies Article;
