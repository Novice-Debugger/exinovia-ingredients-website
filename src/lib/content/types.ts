/**
 * Types for the editable business content in `/content`.
 *
 * Copy strings may contain `{tokens}` (e.g. `{productCount}`, `{minimumOrder}`) that are filled in
 * at render time by `interpolate()`; see `src/lib/content/interpolate.ts` for the token list.
 */

export interface Link {
  label: string;
  href: string;
}

export interface CompanyProfile {
  /** Full trading name, used in titles, emails and legal text. */
  name: string;
  /** Short name for tight spaces. */
  shortName: string;
  /** Two-line logo wordmark rendered next to the logo mark. */
  wordmark: { primary: string; secondary: string };
  tagline: string;
  description: string;
  contact: {
    /** Public email shown on the site (not where form submissions are sent; see NOTIFY_EMAIL_TO). */
    email: string;
    /** Human-readable phone number. */
    phone: string;
    /** WhatsApp number in international format, digits only (e.g. 919876543210). `null` hides WhatsApp links. */
    whatsapp: string | null;
  };
  address: {
    lines: string[];
    city: string;
    region: string;
    postalCode: string;
    country: string;
    /** ISO 3166-1 alpha-2, used in structured data. */
    countryCode: string;
  };
  /** Optional embeddable map URL for the contact page. `null` hides the map. */
  mapEmbedUrl: string | null;
  registration: { gstin: string | null; cin: string | null };
  /** e.g. "Mon–Sat, 10 am – 6 pm IST". `null` hides it. */
  businessHours: string | null;
  /** Phrase used in copy, e.g. "within one business day". */
  responseTime: string;
  social: Link[];
}

export interface IconCard {
  /** Icon name from the registry in `src/components/ui/icon.tsx`. */
  icon: string;
  title: string;
  body: string;
}

export interface HomeContent {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: Link;
    secondaryCta: Link;
    searchPlaceholder: string;
    /** Quick search links under the hero search box. */
    popularSearches: string[];
    /** Decorative "example quote list" card in the hero. */
    exampleList: { title: string; items: { name: string; detail: string }[] };
  };
  highlights: { value: string; label: string }[];
  categoriesSection: { title: string; subtitle: string };
  steps: { title: string; subtitle: string; items: { title: string; body: string }[] };
  audiences: { title: string; subtitle: string; items: IconCard[] };
  benefits: { title: string; items: IconCard[] };
  cta: { title: string; body: string; primary: Link; secondary: Link };
}

export interface AboutContent {
  title: string;
  intro: string;
  sections: { heading: string; paragraphs: string[] }[];
  values: { title: string; items: IconCard[] };
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface LegalPageContent {
  title: string;
  lastUpdated: string;
  sections: { heading: string; paragraphs: string[] }[];
}
