/**
 * Introductions and section headings for the brand pages. Body copy comes from `content/brand.ts`.
 * Strings may use {tokens}; see src/lib/content/tokens.ts.
 */
export const pageContent = {
  about: {
    title: "About Exinovia Ingredients",
    description:
      "A requirement-driven manufacturer and supplier of natural, functional and specialty ingredients, headquartered in Vadodara, Gujarat, India.",
    storyEyebrow: "Our story",
    foundationEyebrow: "Purpose, vision and mission",
    valuesEyebrow: "Our core values",
    valuesTitle: "The principles that guide our decisions",
    philosophyEyebrow: "Business philosophy",
    manifestoEyebrow: "The Exinovia manifesto",
  },
  approach: {
    title: "How we work",
    description:
      "Requirement-driven ingredient manufacturing and supply: we understand your requirement first, then adapt ingredient, quantity, packaging and sourcing options around it.",
    processTitle: "From enquiry to dependable supply",
    differentiatorsTitle: "Four dimensions of flexibility",
    lifecycleTitle: "Supporting every stage of development",
    charterEyebrow: "Our promise to you",
    charterTitle: "The Exinovia Customer Commitment Charter",
    sampleEyebrow: "Samples & development",
    sampleTitle: "Discuss your sample requirements",
    sampleBody:
      "From evaluation and formulation trials to pilot and scale-up, share the ingredient and the purpose of your sample. Sample availability and any applicable charges are confirmed individually.",
  },
  customSourcing: {
    title: "Custom ingredient sourcing",
    description:
      "Explore ingredient possibilities beyond the catalogue. Share your requirement and we will evaluate suitable sourcing options.",
    stepsTitle: "How custom sourcing works",
    steps: [
      {
        title: "Share your requirement",
        body: "Tell us the ingredient, specification, quantity, packaging and intended application.",
      },
      {
        title: "Feasibility evaluation",
        body: "We assess sourcing possibilities, specifications, availability and commercial feasibility.",
      },
      {
        title: "Options and quotation",
        body: "We communicate the available options, commercial terms and any relevant limitations.",
      },
      {
        title: "Supply",
        body: "Agreed requirements are fulfilled responsibly, with applicable documentation as agreed.",
      },
    ],
    formTitle: "Submit a sourcing requirement",
    formIntro: "The more detail you can share, the better we can evaluate suitable options.",
  },
  industries: {
    title: "Industries & customers",
    description:
      "Exinovia Ingredients serves customers across the cosmetics, personal care, essential oils, herbal, nutraceutical, vitamin and mineral ecosystem, at every stage of product development and growth.",
    industriesTitle: "Industries we serve",
    customersTitle: "Customers we work with",
    lifecycleTitle: "Every stage of the journey",
  },
  contact: {
    title: "Connect with Exinovia",
    description:
      "Discuss your ingredient requirements, request product information or explore custom sourcing.",
    checklistTitle: "To help us prepare a quotation, please share:",
    formTitle: "Send us a message",
    formIntro:
      "For quotations, use Submit Your Requirements or the enquiry panel on any ingredient page.",
  },
  quote: {
    title: "Submit Your Requirements",
    description:
      "Several ingredients. One enquiry. List each ingredient with its grade, quantity and packaging, or paste a prepared list. There is no obligation.",
    asideTitle: "What happens next",
    asidePoints: [
      "You receive a reference number as soon as your requirements are registered.",
      "We review each ingredient for suitability, availability and feasibility.",
      "We respond with the relevant commercial details. An enquiry is not a quotation or an order.",
      "One enquiry does not guarantee a single source, shipment or lead time for every ingredient.",
    ],
  },

  product: {
    // Tokens: {name} {segment} {category} plus the site-wide tokens. Used when a product has no
    // description of its own, so every product page carries its own introduction.
    introTemplate:
      "{name} is part of the {companyName} {segment} portfolio, listed under {category}. It is available for requirement-driven supply in customisable quantities and adaptable packaging, from formulation trials to commercial production. Share your grade, specification, quantity and packaging requirements to receive a commercial quotation.",
    assurances: [
      "Customisable quantities",
      "Adaptable packaging",
      "Requirement-specific quotation",
    ],
  },
  products: {
    title: "Ingredient portfolio",
    description:
      "Explore {productCount}+ natural, functional and specialty ingredients across {segmentCount} portfolio segments.",
  },
};
