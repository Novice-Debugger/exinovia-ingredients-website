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
  /** Approved one-line business description (directories, metadata, footer). */
  description: string;
  /** GST registration number. Shown on About (certificate card), not in the footer. */
  gstin?: string;
  contact: {
    /** Public email shown on the site (not where form submissions are sent; see NOTIFY_EMAIL_TO). */
    email: string;
    /** Human-readable phone number. */
    phone: string;
    /** WhatsApp number in international format, digits only (e.g. 919876543210). `null` hides WhatsApp links. */
    whatsapp: string | null;
  };
  location: {
    country: string;
    /** ISO 3166-1 alpha-2, used in structured data. */
    countryCode: string;
  };
  /** Social profiles; `icon` names an icon from `src/components/ui/icon.tsx`. */
  social: (Link & { icon: string })[];
  /**
   * Certifications shown as seals (hero, footer) and chips. `seal` is the two lines drawn inside the
   * seal; `number` and `validUntil` are for reference when renewing and are not displayed.
   */
  certifications: {
    name: string;
    status: string;
    description: string;
    seal: readonly [string, string];
    number: string;
    issuer: string;
    validUntil: string;
  }[];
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
  mission: { statement: string };
  values: { title: string; principle: string; body: string }[];
  philosophy: { statement: string };
  threeE: { word: string; theme: string; value: string; body: string }[];
  progressCycle: string;
  manifesto: string[];
  catalogueNotice: string;
  enquiryChecklist: string[];
}

/** A titled card with an icon (name from `src/components/ui/icon.tsx`) and short tags. */
export interface TaggedCard {
  icon: string;
  title: string;
  body: string;
  tags: string[];
  /** Photo at the top of the card, under `public/`. */
  image?: string;
}

/** Section heading as the 2026 design sets it: a title and a closing phrase in Fraunces italic. */
export interface SectionCopy {
  eyebrow: string;
  title: string;
  accent: string;
  body: string;
}

export interface HomeContent {
  /** Browser tab title and search-engine description. */
  seo: { title: string; description: string };
  hero: {
    eyebrow: string;
    headline: { accent: string; rest: string }[];
    /** One sentence, on phones and desktops. */
    intro: string;
    volume: { before: string; highlight: string; after: string };
    mobileVolumeBefore: string;
    searchPlaceholder: string;
    mobileSearchPlaceholder: string;
    searchButton: string;
    /** Link text on the category cards. */
    tileAction: string;
    /** Heading and link above the category cards (phones and tablets). */
    categoriesTitle: string;
    viewAll: string;
    /** Photos behind the category cards, shown in turn (crossfade). */
    panelImages: string[];
    /** Phones: the photo between the intro and the search field. */
    mobileImage: { src: string; alt: string };
    /** Phones: the "Who we help" carousel (cards from `content/audiences.ts`). */
    whoWeHelp: { eyebrow: string; title: string; accent: string; rest: string };
  };
  why: SectionCopy & {
    link: Link;
    image: { src: string; alt: string };
    cards: {
      icon: string;
      title: string;
      body: string;
      /** What closes the card: the quantity scale, category icons, certifications or location. */
      detail: "scale" | "categories" | "certifications" | "location";
    }[];
    scale: string[];
  };
  industries: SectionCopy & {
    items: TaggedCard[];
    audienceLabel: string;
    audiences: string[];
    mobileAudiences: string;
    /** Phones: the last tile, for industries not in the list. */
    notListed: { title: string; link: Link };
  };
  how: SectionCopy & {
    steps: TaggedCard[];
    ready: { title: string; body: string };
    search: Link;
    mobileSearchLabel: string;
  };
  faq: SectionCopy & {
    mobileEyebrow: string;
    mobileBody: string;
    contact: { title: string; body: string };
    tabs: { id: string; label: string; shortLabel: string; items: FaqItem[] }[];
  };
  cta: { title: string; accent: string; body: string; mobileBody: string; search: Link };
}

export interface FaqItem {
  question: string;
  answer: string;
}
