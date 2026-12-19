/**
 * Introductions and section headings for the brand pages. Body copy comes from `content/brand.ts`.
 * Strings may use {tokens}; see src/lib/content/tokens.ts.
 */
export const pageContent = {
  about: {
    title: "Your ingredient partner, from first batch to full scale",
    description:
      "An India-based ingredient partner for natural, functional and specialty ingredients, from first batch to full scale.",
    seoTitle: "About Exinovia Ingredients | Ingredient Partner in India",
    seoDescription:
      "India-based ingredient partner for cosmetic, personal care, nutraceutical and herbal brands. ISO 9001:2015 certified, WHO-GMP compliant. From 1 kg for feasible ingredients.",
    // The page's two tabs; `id` is also the address that opens the tab (/about#our-story).
    tabs: {
      company: { id: "about-exinovia", label: "About Exinovia" },
      story: { id: "our-story", label: "Our Story & Values" },
    },
    companyEyebrow: "Who we are",
    storyEyebrow: "Our story",
    foundationEyebrow: "Purpose, vision and mission",
    valuesEyebrow: "Our core values",
    valuesTitle: "The principles that guide our decisions",
    philosophyEyebrow: "Business philosophy",
    manifestoEyebrow: "The Exinovia manifesto",
  },
  contact: {
    title: "Connect with Exinovia",
    seoTitle: "Contact Exinovia Ingredients | Cosmetic & Nutraceutical Ingredients, India",
    description:
      "Discuss your ingredient requirements, request product information or ask a question.",
    checklistTitle: "To help us prepare a quotation, please share:",
    formTitle: "Send us a message",
    formIntro: "For quotations, use Submit Your Requirements or the enquiry list in the catalogue.",
  },
  quote: {
    title: "Submit Your Requirements",
    description:
      "Several ingredients. One enquiry. List each ingredient with its grade and quantity, or paste a prepared list. There is no obligation.",
    formTitle: "Your requirements",
    asideTitle: "What happens next",
    asidePoints: [
      "You receive a reference number as soon as your requirements are registered.",
      "We review each ingredient for suitability, availability and feasibility.",
      "We respond with the relevant commercial details. An enquiry is not a quotation or an order.",
      "One enquiry does not guarantee a single source, shipment or lead time for every ingredient.",
    ],
  },

  // The catalogue (/ingredients) and its six category pages.
  catalogue: {
    title: "Product Catalogue",
    seoTitle: "Cosmetic, Herbal & Nutraceutical Ingredients Catalogue",
    seoDescription:
      "Browse cosmetic raw materials, essential oils, herbal extracts, nutraceutical ingredients, vitamins and minerals. From 1 kg for feasible ingredients.",
    description:
      "Browse cosmetic raw materials, essential oils, herbal extracts, nutraceutical ingredients, vitamins and minerals.",
    /** Follows the introduction. */
    listHint: "Add ingredients to your enquiry list and request one quotation for all of them.",
    ask: {
      title: "Can’t find an ingredient?",
      accent: "Ask us.",
      body: "Our catalogue keeps growing. Share the ingredient, INCI or CAS number and we’ll check availability for you.",
      action: "Request an ingredient",
    },
  },
  // Wording shared by every ingredient page; the rest comes from the catalogue data.
  ingredient: {
    quote: {
      title: "Request a quotation",
      body: "Tell us how much you need. A real person replies to every enquiry.",
      note: "Product specification shared with your quotation",
    },
    specificationNote:
      "Typical values for reference. The exact specification is shared with your quotation.",
    more: {
      title: "Sourcing more than one ingredient?",
      body: "Add every ingredient you need to your enquiry list and get one quotation for all of them.",
      action: "Browse the catalogue",
    },
    relatedIntro:
      "Ingredients formulators often combine with it. Add them to the same enquiry for one quotation.",
  },
  // Shown at /blogs until the first articles are published.
  articles: {
    title: "Blogs & Articles",
    description:
      "Easy-to-read articles on cosmetic, herbal and nutraceutical ingredients: what they are, how they are commonly used and what to check when you buy them.",
    comingSoon: {
      title: "Our first articles are on their way",
      body: "Until then, browse the catalogue or ask our team about an ingredient.",
    },
  },
};
