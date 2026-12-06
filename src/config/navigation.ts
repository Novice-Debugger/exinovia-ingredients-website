import type { Link } from "@/lib/content/types";

/** Main header links. The "Products" menu is generated from the catalog categories. */
export const mainNavigation: Link[] = [
  { label: "About", href: "/about" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

export const footerNavigation: { title: string; links: Link[] }[] = [
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "FAQ", href: "/faq" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy policy", href: "/privacy" },
    ],
  },
  {
    title: "Get a quote",
    links: [
      { label: "All products", href: "/products" },
      { label: "Your quote list", href: "/quote" },
    ],
  },
];
