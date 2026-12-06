import type { AboutContent } from "@/lib/content/types";

export const aboutContent = {
  title: "About {companyName}",
  intro:
    "{companyName} is a Vadodara-based supplier of cosmetic raw materials. We make professional-grade ingredients accessible to everyone, from first-time soap makers to growing skincare brands, in exactly the quantities they need.",
  sections: [
    {
      heading: "What we do",
      paragraphs: [
        "We supply {productCount}+ ingredients across {categoryCount} categories: essential oils and aroma chemicals, carrier oils, butters and waxes, herbal extracts, standardised actives, emulsifiers, surfactants, preservatives, thickeners, clays, ready bases and more.",
        "Instead of fixed pack sizes and online checkout, we work on quotes. You tell us what you need and how much, and we come back with current pricing, availability and delivery options. That way you never pay for more than you use.",
      ],
    },
    {
      heading: "Who we work with",
      paragraphs: [
        "Our customers include direct-to-consumer and indie beauty brands, home and hobby soap makers, Ayurvedic and herbal formulators, and manufacturers who need a dependable source for small and medium volumes.",
      ],
    },
  ],
  values: {
    title: "How we work",
    items: [
      {
        icon: "scale",
        title: "Any quantity",
        body: "From {minimumOrder} for trials up to bulk for production runs.",
      },
      {
        icon: "shield-check",
        title: "Transparent quotes",
        body: "Clear pricing for the exact grade, quantity and packing you ask for.",
      },
      {
        icon: "message-circle",
        title: "Personal support",
        body: "Speak to a person who can help you choose the right ingredient.",
      },
    ],
  },
} satisfies AboutContent;
