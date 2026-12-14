/**
 * Types for the editable business content in `/content`.
 *
 * Copy strings may contain `{tokens}` (e.g. `{productCount}`, `{segmentCount}`) that are filled in
 * at render time; see `src/lib/content/tokens.ts` for the token list.
 */

export interface Link {
  label: string;
  href: string;
}

export interface CompanyProfile {
  /** Full trading name, used in titles, emails and legal text. */
  name: string;
  /** Short name, used after the full name has been established. */
  shortName: string;
  /** Two-line logo wordmark rendered next to the logo mark. */
  wordmark: { primary: string; secondary: string };
  /** Approved one-line business description (directories, metadata, footer). */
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
  social: Link[];
}

export interface TitledText {
  title: string;
  body: string;
}

export interface IconCard extends TitledText {
  /** Icon name from the registry in `src/components/ui/icon.tsx`. */
  icon: string;
}

/** The approved brand foundation, see `content/brand.ts`. */
export interface BrandFoundation {
  tagline: { text: string; description: string; pendingTrademarkClearance: boolean };
  essence: { statement: string; elaboration: string };
  oneLiner: string;
  corporateDescription: { title: string; paragraphs: string[] };
  story: { headline: string; paragraphs: string[]; centralBelief: string };
  purpose: { statement: string; paragraphs: string[] };
  vision: { statement: string; paragraphs: string[] };
  mission: { statement: string; pillars: TitledText[] };
  values: { title: string; principle: string; body: string }[];
  philosophy: { statement: string };
  approach: { steps: TitledText[] };
  differentiators: (IconCard & { expression: string })[];
  lifecycle: { stages: string[] };
  industries: IconCard[];
  customers: (IconCard & { message: string })[];
  threeE: { word: string; theme: string; value: string; body: string }[];
  progressCycle: string;
  manifesto: string[];
  promise: { statement: string; narrative: string };
  charter: { intro: string; items: TitledText[]; closing: string };
  responsibleFlexibility: string;
  catalogueNotice: string;
  enquiryChecklist: string[];
}

export interface HomeContent {
  hero: {
    eyebrow: string;
    subtitle: string;
    primaryCta: Link;
    secondaryCta: Link;
    searchPlaceholder: string;
    exploreSuggestions: string[];
    exampleRequirement: { title: string; rows: { label: string; value: string }[]; action: string };
  };
  highlights: { value: string; label: string }[];
  portfolio: { eyebrow: string; title: string; subtitle: string };
  capabilities: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: { icon: string; pillar: string; headline: string; body: string; link: Link }[];
  };
  corporate: { eyebrow: string; link: Link };
  lifecycle: { eyebrow: string; title: string; subtitle: string };
  approach: { eyebrow: string; title: string; subtitle: string; link: Link };
  customers: { eyebrow: string; title: string; subtitle: string };
  philosophy: { eyebrow: string; subtitle: string };
  customSourcing: { title: string; body: string; cta: Link };
  cta: { title: string; body: string; primary: Link; secondary: Link };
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
