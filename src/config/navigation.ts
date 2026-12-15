import type { Link } from "@/lib/content/types";

/**
 * Main header and mobile menu, in order. `"catalogue"` marks where the Product Catalogue menu goes
 * (built from the catalogue categories). "Blogs & Articles" joins after it once the blog is built.
 */
export const mainNavigation: (Link | "catalogue")[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  "catalogue",
  { label: "Contact Us", href: "/contact" },
];

export const catalogueLink: Link = { label: "Product Catalogue", href: "/products" };

/** The enquiry call to action in the header, mobile menu and closing panels. */
export const enquiryLink: Link = { label: "Send an enquiry", href: "/quote" };

/**
 * A footer entry. `href: null` shows the label as plain text: the footer's page links are wired up
 * once every page of the 2026 design is built.
 */
export interface FooterItem {
  label: string;
  /** Shorter label for the phone layout, if different. */
  shortLabel?: string;
  href: string | null;
}

/** Footer "Company" column (the "Ingredients" column lists the catalogue categories). */
export const footerCompany: FooterItem[] = [
  { label: "Home", href: null },
  { label: "About Us", href: null },
  { label: "Product Catalogue", href: null },
  { label: "Blogs & Articles", href: null },
  { label: "Contact Us", href: null },
  { label: "How it works", href: null },
  { label: "Quality & certifications", href: null },
  { label: "FAQs", href: null },
];

/** Links in the footer's bottom row. */
export const footerLegal: FooterItem[] = [
  { label: "Privacy policy", shortLabel: "Privacy", href: "/privacy" },
  { label: "Terms of use", shortLabel: "Terms", href: "/terms" },
  { label: "Sitemap", href: null },
];

/** Whether the footer's "Ingredients" column links to the category pages (see `FooterItem`). */
export const footerCategoryLinks = false;
