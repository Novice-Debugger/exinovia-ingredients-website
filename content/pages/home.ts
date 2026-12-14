import type { HomeContent } from "@/lib/content/types";

/** Home page copy. Brand statements (tagline, one-liner, values…) come from `content/brand.ts`. */
export const homeContent = {
  hero: {
    eyebrow: "Ingredient manufacturing & supply · Vadodara, India",
    subtitle:
      "A requirement-driven manufacturer and supplier of natural, functional and specialty ingredients, offering flexible quantities and customised packaging solutions.",
    primaryCta: { label: "Explore Our Ingredients", href: "/products" },
    secondaryCta: { label: "Submit Your Requirements", href: "/quote" },
    searchPlaceholder: "Find the ingredient you require.",
    exploreSuggestions: ["Niacinamide", "Shea butter", "Lavender oil", "Ashwagandha", "Kaolin"],
    exampleRequirement: {
      title: "Example requirement",
      rows: [
        { label: "Ingredient", value: "Shea Butter" },
        { label: "Grade", value: "Unrefined" },
        { label: "Quantity", value: "5 kg" },
        { label: "Packaging", value: "5 × 1 kg" },
        { label: "Delivery", value: "Pune, Maharashtra" },
      ],
      action: "Request a Quotation",
    },
  },
  highlights: [
    { value: "{productCount}+", label: "Ingredients in the catalogue" },
    { value: "{segmentCount}", label: "Portfolio segments" },
    { value: "Flexible", label: "Quantities and packaging" },
    { value: "Custom", label: "Ingredient sourcing" },
  ],
  portfolio: {
    eyebrow: "Our ingredient portfolio",
    title: "Diverse ingredients. Greater possibilities.",
    subtitle:
      "Explore natural, functional and specialty ingredients across six portfolio segments, through a single business partner.",
  },
  capabilities: {
    eyebrow: "Capabilities",
    title: "Requirement-driven ingredient manufacturing and supply",
    subtitle:
      "Every capability is subject to assessment of suitability, availability and feasibility, and confirmed in your quotation.",
    items: [
      {
        icon: "layers",
        pillar: "Manufacturing & supply",
        headline: "One portfolio. Diverse possibilities.",
        body: "Natural, functional and specialty ingredients across six portfolio segments.",
        link: { label: "Explore Our Ingredients", href: "/products" },
      },
      {
        icon: "scale",
        pillar: "Customisable quantities",
        headline: "The quantity you require.",
        body: "Communicate your actual requirement, from samples and formulation trials to commercial procurement.",
        link: { label: "Submit Your Requirements", href: "/quote" },
      },
      {
        icon: "package",
        pillar: "Customised packaging",
        headline: "Packaging with purpose.",
        body: "Discuss suitable pack sizes and arrangements for your storage, handling and consumption.",
        link: { label: "Submit Your Requirements", href: "/quote" },
      },
      {
        icon: "search",
        pillar: "Custom ingredient sourcing",
        headline: "Beyond what is listed.",
        body: "Share specific requirements for ingredients or specifications that are not in the catalogue.",
        link: { label: "Explore Custom Sourcing", href: "/custom-sourcing" },
      },
      {
        icon: "blend",
        pillar: "Consolidated procurement",
        headline: "Multiple ingredients. One coordinated enquiry.",
        body: "List several ingredients, or paste a prepared list, and submit them together.",
        link: { label: "Submit Your Requirements", href: "/quote" },
      },
      {
        icon: "trending-up",
        pillar: "From development to scale",
        headline: "From exploration to commercial progression.",
        body: "Sample and development requirements today, commercial-scale supply as your requirements evolve.",
        link: { label: "Discuss Your Sample Requirements", href: "/approach#samples" },
      },
    ],
  },
  corporate: {
    eyebrow: "About Exinovia Ingredients",
    link: { label: "About Exinovia", href: "/about" },
  },
  lifecycle: {
    eyebrow: "Every stage of growth",
    title: "From initial formulation to commercial production",
    subtitle:
      "Whether your requirement arises from an initial concept, a formulation trial, an emerging product line or established production, we support ingredient procurement at every stage.",
  },
  approach: {
    eyebrow: "How we work",
    title: "Understanding your requirements. Adapting our solutions.",
    subtitle: "A clear, transparent process from your first enquiry to dependable supply.",
    link: { label: "Learn how we work", href: "/approach" },
  },
  customers: {
    eyebrow: "Who we work with",
    title: "Professional supply, accessible at every stage of growth",
    subtitle:
      "From established manufacturers to independent formulators, every customer requirement receives professional attention, irrespective of business size or procurement quantity.",
  },
  philosophy: {
    eyebrow: "Our philosophy",
    subtitle: "Our mindset. Our approach. Our purpose.",
  },
  customSourcing: {
    title: "Explore ingredient possibilities beyond the catalogue.",
    body: "If your requirement is not listed, share the ingredient, specification and quantity. We will evaluate suitable sourcing possibilities and communicate the available options.",
    cta: { label: "Explore Custom Sourcing", href: "/custom-sourcing" },
  },
  cta: {
    title: "Discuss your ingredient requirements",
    body: "Share the ingredients, grades, quantities and packaging you need. We will evaluate your requirement and respond with the corresponding commercial details.",
    primary: { label: "Request a Quotation", href: "/quote" },
    secondary: { label: "Connect with Exinovia", href: "/contact" },
  },
} satisfies HomeContent;
