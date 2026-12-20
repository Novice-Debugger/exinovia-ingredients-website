import type { Link } from "@/lib/content/types";

/**
 * Main header and mobile menu, in order. `"catalogue"` marks where the Product Catalogue menu goes
 * (built from the catalogue categories).
 */
export const mainNavigation: (Link | "catalogue")[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  "catalogue",
  { label: "Blogs & Articles", href: "/blogs" },
  { label: "Contact Us", href: "/contact" },
];

export const catalogueLink: Link = { label: "Product Catalogue", href: "/ingredients" };

/** The enquiry call to action in the header, mobile menu and closing panels. */
export const enquiryLink: Link = { label: "Send an enquiry", href: "/quote" };

/**
 * A footer entry. `href: null` shows the label as plain text, for a page that does not exist yet.
 */
export interface FooterItem {
  label: string;
  /** Shorter label for the phone layout, if different. */
  shortLabel?: string;
  href: string | null;
}

/** Footer "Company" column (the "Ingredients" column lists the catalogue categories). */
export const footerCompany: FooterItem[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Product Catalogue", href: "/ingredients" },
  { label: "Blogs & Articles", href: "/blogs" },
  { label: "Contact Us", href: "/contact" },
  { label: "FAQs", href: "/faq" },
];

/** Links in the footer's bottom row. */
export const footerLegal: FooterItem[] = [
  { label: "Privacy policy", shortLabel: "Privacy", href: "/privacy" },
  { label: "Terms of use", shortLabel: "Terms", href: "/terms" },
  { label: "Sitemap", href: "/site-map" },
];
