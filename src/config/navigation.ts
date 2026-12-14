import type { Link } from "@/lib/content/types";

/** Main header links. The "Ingredients" menu before them is generated from the catalogue segments. */
export const mainNavigation: Link[] = [
  { label: "How We Work", href: "/approach" },
  { label: "Custom Sourcing", href: "/custom-sourcing" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const footerNavigation: { title: string; links: Link[] }[] = [
  {
    title: "Company",
    links: [
      { label: "About Exinovia", href: "/about" },
      { label: "How We Work", href: "/approach" },
      { label: "Industries & Customers", href: "/industries" },
      { label: "Custom Sourcing", href: "/custom-sourcing" },
      { label: "FAQ", href: "/faq" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Requirements",
    links: [
      { label: "Explore Our Ingredients", href: "/products" },
      { label: "Submit Your Requirements", href: "/quote" },
      { label: "Privacy policy", href: "/privacy" },
    ],
  },
];
