import type { Link } from "@/lib/content/types";

/**
 * Main header and mobile menu, in order. `"ingredients"` marks where the Ingredients menu goes (it is
 * generated from the catalogue segments). Other pages are linked from the footer.
 */
export const mainNavigation: (Link | "ingredients")[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  "ingredients",
  { label: "Contact Us", href: "/contact" },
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
      { label: "Terms of use", href: "/terms" },
    ],
  },
];
