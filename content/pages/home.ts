import type { HomeContent } from "@/lib/content/types";

/** Home page copy. Brand statements (tagline, one-liner, values…) come from `content/brand.ts`. */
export const homeContent = {
  hero: {
    eyebrow: "Ingredient manufacturing & supply · Vadodara, India",
    subtitle:
      "A requirement-driven manufacturer and supplier of natural, functional and specialty ingredients, offering flexible quantities and customised packaging solutions.",
    primaryCta: { label: "Explore Our Ingredients", href: "/products" },
    secondaryCta: { label: "Submit Your Requirements", href: "/quote" },
    searchPlaceholder: "Search the ingredient portfolio, e.g. niacinamide, shea butter…",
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
    title: "Diverse ingredients. Diverse possibilities.",
    subtitle:
      "Explore natural, functional and specialty ingredients across six portfolio segments, through a single business partner.",
  },
  differentiators: {
    eyebrow: "Why Exinovia",
    title: "Ingredient procurement aligned with your actual requirements",
    subtitle:
      "Our requirement-driven approach brings together portfolio diversity, customisable quantities, adaptable packaging and custom sourcing.",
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
