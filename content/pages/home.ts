import type { HomeContent } from "@/lib/content/types";

export const homeContent = {
  hero: {
    eyebrow: "Cosmetic raw materials · Vadodara, India",
    title: "Cosmetic ingredients in exactly the quantity you need",
    subtitle:
      "From {minimumOrder} trial packs to bulk orders. Browse {productCount}+ ingredients, add them to one quote list and get a price {responseTime}.",
    primaryCta: { label: "Browse products", href: "/products" },
    secondaryCta: { label: "How it works", href: "#how-it-works" },
    searchPlaceholder: "Search ingredients, e.g. shea butter, niacinamide…",
    popularSearches: ["Shea butter", "Niacinamide", "Lavender oil", "Kaolin clay", "Soap base"],
    exampleList: {
      title: "Example quote list",
      items: [
        { name: "Shea Butter", detail: "Unrefined · 500 g" },
        { name: "Niacinamide", detail: "100 g" },
        { name: "Lavender Oil", detail: "50 ml" },
        { name: "Sodium Hydroxide", detail: "Flakes · 1 kg" },
      ],
    },
  },
  highlights: [
    { value: "{productCount}+", label: "ingredients" },
    { value: "{categoryCount}", label: "categories" },
    { value: "{minimumOrder}", label: "minimum order" },
    { value: "Free", label: "no-obligation quotes" },
  ],
  categoriesSection: {
    title: "Shop by category",
    subtitle:
      "Naturals, formulation chemicals and ready bases for skincare, haircare and soap making.",
  },
  steps: {
    title: "How it works",
    subtitle: "No sign-up, no online payment. Tell us what you need and we'll send you a quote.",
    items: [
      {
        title: "Build your quote list",
        body: "Browse by category or search, then add each ingredient with the grade and quantity you need.",
      },
      {
        title: "Send one request",
        body: "Share your contact details and any notes on packing, documents or timelines. It takes a minute.",
      },
      {
        title: "Get your quote",
        body: "We reply {responseTime} with prices, availability and delivery details. Confirm, and we dispatch.",
      },
    ],
  },
  audiences: {
    title: "Made for makers of every size",
    subtitle: "Whether you're testing a first batch or scaling a brand, order only what you need.",
    items: [
      {
        icon: "sparkles",
        title: "D2C & indie brands",
        body: "Trial quantities for new formulations, then repeat orders as your products grow.",
      },
      {
        icon: "package",
        title: "Home & hobby soap makers",
        body: "Oils, butters, lye, bases, clays and fragrances in small packs, with no bulk commitment.",
      },
      {
        icon: "flask-conical",
        title: "Formulators & manufacturers",
        body: "One partner for naturals and formulation chemicals, from sample to production volumes.",
      },
    ],
  },
  benefits: {
    title: "Why order from {companyShortName}",
    items: [
      {
        icon: "scale",
        title: "Any quantity",
        body: "Start from {minimumOrder}. No minimum bulk order to unlock a price.",
      },
      {
        icon: "layers",
        title: "One list, one quote",
        body: "Combine oils, actives, preservatives and packaging needs into a single request.",
      },
      {
        icon: "message-circle",
        title: "Real people, quick replies",
        body: "Talk to us by phone, WhatsApp or email. We help you pick the right grade.",
      },
      {
        icon: "search",
        title: "Can't find it? Ask",
        body: "Add any ingredient that isn't listed to your quote list and we'll try to source it.",
      },
    ],
  },
  cta: {
    title: "Ready to source your next batch?",
    body: "Add ingredients to your quote list, or just tell us what you need.",
    primary: { label: "Start a quote", href: "/products" },
    secondary: { label: "Contact us", href: "/contact" },
  },
} satisfies HomeContent;
