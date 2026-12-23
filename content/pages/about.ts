/**
 * About page copy (2026 design). The story and founder quote are draft copy approved by the founder
 * to go live. Purpose, vision and mission stay in `content/brand.ts`; set `showFoundation` to show
 * them on the page again.
 */
export const aboutContent = {
  hero: {
    title: "Your ingredient partner, from",
    accent: "first batch to full scale.",
    image: "/images/about/hero.webp",
    imageAlt: "Cosmetic, herbal and nutraceutical ingredients in glass dishes on a pale surface",
  },
  intro: {
    eyebrow: "About Exinovia",
    body: "Exinovia Ingredients is an India-based ingredient partner for cosmetic, personal care, nutraceutical and herbal brands. We bring together natural, functional and specialty ingredients, with consistent quality and volumes that fit your stage, from 1 kg for feasible ingredients.",
  },
  standFor: {
    eyebrow: "What we stand for",
    title: "Explore. Evolve.",
    accent: "Empower.",
    body: "Our tagline is also how we work with every brand.",
    cards: [
      {
        word: "Explore.",
        title: "Explore ingredients",
        body: "A wide range of cosmetic ingredients, essential oils, herbal extracts, nutraceuticals, vitamins and minerals, in one catalogue you can search by name, INCI or CAS number.",
        image: "/images/about/explore.webp",
        imagePosition: "object-left",
      },
      {
        word: "Evolve.",
        title: "Evolve formulations",
        body: "Start with a trial quantity from 1 kg for feasible ingredients, refine your formulation, then scale to regular and bulk supply at the same specification.",
        image: "/images/about/evolve.webp",
        imagePosition: "object-center",
      },
      {
        word: "Empower.",
        title: "Empower brands",
        body: "Consistent quality, specifications shared with every quotation and a real person on every enquiry, so you can launch and grow with confidence.",
        image: "/images/about/empower.webp",
        imagePosition: "object-center",
      },
    ],
  },
  story: {
    eyebrow: "Who we are",
    title: "Quality ingredients,",
    accent: "within reach of every brand.",
    paragraphs: [
      "Exinovia Ingredients was founded with a simple idea: quality ingredients should be within reach of every brand, not only those that can order by the drum.",
      "Many formulators, startups and growing brands struggle with high minimum order quantities, scattered suppliers and unclear specifications. We set out to change that by building one dependable source for the ingredients they need, in the quantities they actually use.",
      "Today we work with brand owners, contract manufacturers, R&D labs and D2C brands across India, supporting them from the first trial batch to full-scale production.",
    ],
    image: "/images/about/who-we-are.webp",
    imageAlt: "Hands opening a foil pouch of white ingredient powder",
    founder: {
      name: "Aatam Shah",
      role: "Founder, Exinovia Ingredients",
      image: "/images/about/founder.webp",
      imageAlt: "Aatam Shah, founder of Exinovia Ingredients, at his desk",
      quote:
        "We started Exinovia to make sourcing simpler for the brands we admire most: the ones experimenting, learning and growing. If you are building something, we want to be the partner who makes the ingredients part easy.",
    },
  },
  approach: {
    eyebrow: "Our approach",
    title: "What partnering with us",
    accent: "looks like.",
    body: "Four commitments that shape every enquiry, quotation and delivery.",
    /** `icon` names a brand icon (src/components/ui/brand-icons.ts). */
    items: [
      {
        icon: "quality-check",
        title: "Quality first",
        body: "Every ingredient is supplied against an agreed specification, shared with your quotation.",
      },
      {
        icon: "custom-quantity",
        title: "Volumes that fit",
        body: "Start from 1 kg for feasible ingredients and scale to regular or bulk supply.",
      },
      {
        icon: "chat",
        title: "Clear communication",
        body: "A real person on every enquiry, with straight answers on availability and lead time.",
      },
      {
        icon: "partnership",
        title: "Long-term partnership",
        body: "One accountable point of contact as your range and volumes grow.",
      },
    ],
  },
  quality: {
    eyebrow: "Quality & certifications",
    title: "Quality you can",
    accent: "check.",
    body: "We follow an ISO 9001:2015 certified quality management system, are WHO-GMP compliant and are a GST-registered business in India.",
    shortBody: "ISO 9001:2015 certified, WHO-GMP compliant and GST-registered in India.",
    certificates: [
      {
        title: "ISO 9001:2015",
        body: "Certified quality management system",
        image: "/images/about/certificate-iso-9001.webp",
        imageAlt: "Exinovia Ingredients ISO 9001:2015 certificate of registration",
      },
      {
        title: "WHO-GMP",
        body: "Compliant with good manufacturing practice",
        image: "/images/about/certificate-who-gmp.webp",
        imageAlt: "Exinovia Ingredients WHO-GMP certificate of compliance",
      },
      {
        title: "GST registration",
        // The GSTIN from `content/company.ts` follows.
        body: "GSTIN",
        image: "/images/about/certificate-gst.webp",
        imageAlt: "Exinovia Ingredients GST registration certificate",
      },
    ],
  },
  audiences: {
    eyebrow: "Who we work with",
    title: "Built for every stage of",
    accent: "your growth.",
  },
  cta: {
    title: "Let’s build your next formulation.",
    accent: "Together.",
    body: "Tell us what you are working on. A real person replies to every enquiry.",
    primary: { label: "Send an enquiry", href: "/quote" },
    secondary: { label: "Browse catalogue", href: "/ingredients" },
  },
  /** Purpose, vision and mission (content/brand.ts): kept, hidden for now. */
  showFoundation: false,
};
