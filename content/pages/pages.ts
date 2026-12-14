/**
 * Introductions and section headings for the brand pages. Body copy comes from `content/brand.ts`.
 * Strings may use {tokens}; see src/lib/content/tokens.ts.
 */
export const pageContent = {
  about: {
    title: "About Exinovia Ingredients",
    description:
      "A requirement-driven manufacturer and supplier of natural, functional and specialty ingredients, headquartered in Vadodara, Gujarat, India.",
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
  approach: {
    title: "How we work",
    description:
      "Requirement-driven ingredient manufacturing and supply: we understand your requirement first, then adapt ingredient, quantity and sourcing options around it.",
    processTitle: "From enquiry to dependable supply",
    differentiatorsTitle: "Three dimensions of flexibility",
    lifecycleTitle: "Supporting every stage of development",
    charterEyebrow: "Our promise to you",
    charterTitle: "The Exinovia Customer Commitment Charter",
  },
  customSourcing: {
    title: "Custom ingredient sourcing",
    description:
      "Explore ingredient possibilities beyond the catalogue. Share your requirement and we will evaluate suitable sourcing options.",
    stepsTitle: "How custom sourcing works",
    steps: [
      {
        title: "Share your requirement",
        body: "Tell us the ingredient, specification, quantity and intended application.",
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

  product: {
    // Tokens: {name} {segment} plus the site-wide tokens. Used when a product has no description of
    // its own, so every product page carries its own introduction.
    introTemplate:
      "{name} is part of the {companyName} {segment} portfolio. It is available for requirement-driven supply in customisable quantities, from formulation trials to commercial production. Share your grade, specification and quantity requirements to receive a commercial quotation.",
    // The three information depths of an ingredient profile (Blueprint WS06).
    profile: {
      identify: { step: "01 Identify", title: "Ingredient identity" },
      understand: {
        step: "02 Understand",
        title: "Characteristics and context",
        contextLabel: "Category context",
      },
      evaluate: {
        step: "03 Evaluate",
        title: "Specification and quotation",
        intro:
          "Grade, specification and documentation are confirmed for your specific requirement at quotation.",
        // `tab` opens that form in the enquiry panel: rfq or documentation.
        items: [
          {
            icon: "quotation",
            title: "Specification",
            body: "Share the grade, specification or standard you require, and we will confirm what can be supplied.",
            action: { label: "Request a Quotation", tab: "rfq" },
          },
          {
            icon: "documents",
            title: "Documentation",
            body: "Request a technical data sheet, safety data sheet or certificate of analysis for this ingredient.",
            action: { label: "Request Documents", tab: "documentation" },
          },
          {
            icon: "sample",
            title: "Samples",
            body: "Samples are arranged as your enquiry progresses. Mention any sample requirement in your quotation request.",
            action: { label: "Request a Quotation", tab: "rfq" },
          },
          {
            icon: "custom-quantity",
            title: "Quantity",
            body: "Customisable quantities from development to commercial supply, usually from 1 kg. Smaller quantities are considered case by case.",
            action: { label: "Request a Quotation", tab: "rfq" },
          },
        ],
      },
    },
  },
  // Category and segment landing pages (Blueprint WS06 category content).
  catalogue: {
    capabilities: {
      eyebrow: "Arranged around your requirement",
      // Pillars from the homepage capabilities (content/pages/home.ts), matched by `pillar`.
      pillars: [
        "Customisable quantities",
        "Custom ingredient sourcing",
        "Consolidated procurement",
        "From development to scale",
      ],
    },
    segmentListing: { title: "All {segment}" },
    sourcingInvite: {
      title: "Requirement not listed?",
      body: "Explore ingredient possibilities beyond the catalogue. Share the ingredient, specification and quantity, and we will evaluate suitable sourcing options.",
      primary: { label: "Explore Custom Sourcing", href: "/custom-sourcing" },
      secondary: { label: "Submit Your Requirements", href: "/quote" },
    },
  },
  products: {
    title: "Ingredient portfolio",
    description:
      "Explore {productCount}+ natural, functional and specialty ingredients across {segmentCount} portfolio segments.",
  },
};
