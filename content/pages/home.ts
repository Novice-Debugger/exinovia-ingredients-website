import type { HomeContent } from "@/lib/content/types";

/**
 * Home page copy, as in the 2026 site design. Certifications, contact details and social profiles
 * come from `content/company.ts`; categories (names, icons, illustrations) from
 * `content/catalog/categories.json`. "Mobile" fields are the shorter wording used on phones.
 */
export const homeContent = {
  seo: {
    title: "Cosmetic & Nutraceutical Ingredients in India | Exinovia",
    description:
      "Cosmetic raw materials, herbal extracts, essential oils, vitamins and nutraceutical ingredients, from 1 kg for feasible ingredients. ISO 9001 & WHO-GMP.",
  },
  hero: {
    eyebrow: "Cosmetic, nutraceutical & herbal ingredients in India",
    headline: [
      { accent: "Explore", rest: "ingredients." },
      { accent: "Evolve", rest: "formulations." },
      { accent: "Empower", rest: "brands." },
    ],
    intro:
      "Natural, functional and specialty ingredients for cosmetics, nutraceuticals and herbal formulations.",
    volume: {
      before: "Customised volumes, starting from",
      highlight: "1 kg",
      after: "for feasible ingredients.",
    },
    mobileVolumeBefore: "Customised volumes from",
    searchPlaceholder: "Search by ingredient name or INCI name",
    mobileSearchPlaceholder: "Ingredient or INCI name",
    searchButton: "Search",
    // Category cards on the blue panel; the title and link above them show on phones and tablets.
    tileAction: "Explore",
    categoriesTitle: "Ingredients by category",
    viewAll: "View all",
    panelImages: [
      "/images/home/hero-panel-1.webp",
      "/images/home/hero-panel-2.webp",
      "/images/home/hero-panel-3.webp",
    ],
    mobileImage: {
      src: "/images/home/hero-mobile.webp",
      alt: "Herbal powders, cosmetic actives, vitamins, essential oils, minerals and supplement ingredients",
    },
    whoWeHelp: {
      eyebrow: "Who we help",
      title: "Serving at",
      accent: "every stage",
      rest: "of your growth.",
    },
  },
  why: {
    eyebrow: "Why Exinovia",
    title: "One ingredient partner,",
    accent: "for every batch size.",
    body: "From trial batches to regular production, with consistent quality at every step.",
    image: {
      src: "/images/home/why-exinovia.webp",
      alt: "Ingredient pouches and fibre drum in different sizes",
      width: 1586,
      height: 992,
      position: "50% 78%",
    },
    points: [
      {
        icon: "scale",
        title: "Start from 1 kg",
        body: "Low MOQ for feasible ingredients. Scale to bulk when your formulation is ready.",
      },
      {
        icon: "layers",
        title: "Many ingredients, one partner",
        body: "Cosmetic, herbal, essential oil and nutraceutical ingredients through one point of contact.",
      },
      {
        icon: "shield-check",
        title: "Quality you can check",
        body: "ISO 9001:2015 certified and WHO-GMP compliant. Specifications shared on request.",
      },
    ],
    retired: {
      body: "From trial and small-batch production to regular manufacturing runs, we bring together the cosmetic raw materials, herbal extracts, essential oils and nutraceutical ingredients your formulations need, with consistent quality and a low minimum order quantity.",
      link: { label: "How we work", href: "/about" },
      cards: [
        {
          icon: "scale-up",
          title: "Low MOQ: start small, scale when ready",
          body: "Start from 1 kg for feasible ingredients, then move to bulk volumes as your formulation grows.",
        },
        {
          icon: "consolidation",
          title: "Many ingredients, one partner",
          body: "Cosmetic ingredients, essential oils, herbal extracts, nutraceuticals, vitamins and minerals, through one point of contact.",
        },
        {
          icon: "documents",
          title: "Quality you can check",
          body: "ISO 9001:2015 certified and WHO-GMP compliant, with product specifications shared on request.",
        },
        {
          icon: "chat",
          title: "A real person on every enquiry",
          body: "Talk directly to our team about grades, quantities, pricing and timelines.",
        },
      ],
      scale: ["1 kg", "25 kg", "100 kg", "Bulk"],
    },
  },
  industries: {
    eyebrow: "Industries we serve",
    title: "Ingredients for cosmetics,",
    middle: "pharma, food",
    accent: "and beyond.",
    body: "Manufacturers and brands across eight industries source their raw materials with us, from 1 kg for feasible ingredients.",
    image: {
      src: "/images/about/brand-owners-m.webp",
      alt: "Skin care, hair care and personal care products",
      width: 1860,
      height: 846,
    },
    items: [
      {
        icon: "industry-cosmetics",
        title: "Cosmetics & personal care",
        body: "Cosmetic raw materials, actives and botanical extracts for skin care, hair care, oral care, baby care and toiletries.",
        tags: ["Skin care", "Hair care", "Toiletries"],
        image: "/images/home/industry-cosmetics.webp",
      },
      {
        icon: "industry-nutraceuticals",
        title: "Nutraceuticals & supplements",
        body: "Nutraceutical raw materials for dietary supplements, sports nutrition and wellness: capsules, tablets, powders and gummies.",
        tags: ["Vitamins", "Minerals", "Plant extracts"],
        image: "/images/home/industry-nutraceuticals.webp",
      },
      {
        icon: "industry-pharmaceuticals",
        title: "Pharmaceuticals",
        body: "Vitamins, minerals and herbal extracts for pharmaceutical, OTC and healthcare formulations.",
        tags: ["Vitamins", "Minerals", "Herbal extracts"],
        image: "/images/home/industry-pharmaceuticals.webp",
      },
      {
        icon: "herbal-extracts",
        title: "Ayurvedic & herbal",
        body: "Herbal extracts and plant powders for Ayurvedic, herbal and natural formulations.",
        tags: ["Herbal extracts", "Plant powders"],
        image: "/images/home/industry-ayurvedic.webp",
      },
      {
        icon: "food-beverage",
        title: "Food & beverage",
        body: "Vitamins, minerals and natural extracts for functional foods, beverages and fortification.",
        tags: ["Vitamins", "Minerals", "Natural extracts"],
        image: "/images/home/industry-food.webp",
      },
      {
        icon: "animal-nutrition",
        title: "Animal & pet nutrition",
        body: "Vitamins, minerals and herbal extracts for feed supplements, veterinary products and pet care.",
        tags: ["Vitamins", "Minerals", "Herbal extracts"],
        image: "/images/home/industry-animal.webp",
      },
      {
        icon: "industry-home-care",
        title: "Home care",
        body: "Essential oils and natural ingredients for cleaners, detergents, air fresheners and home fragrance.",
        tags: ["Essential oils", "Natural actives"],
        image: "/images/home/industry-home-care.webp",
      },
      {
        icon: "industry-aromatherapy",
        title: "Aromatherapy & fragrance",
        body: "Essential oils and aromatic ingredients for aromatherapy, perfumery, spa and wellness products.",
        tags: ["Essential oils", "Aromatics"],
        image: "/images/home/industry-aromatherapy.webp",
      },
    ],
    note: "We work with brand owners, contract manufacturers, R&D labs, startups and D2C brands.",
    retired: {
      body: "From skin care and supplements to medicines, functional foods, animal nutrition and home care, Exinovia helps manufacturers and brands source cosmetic raw materials, herbal extracts, essential oils, vitamins, minerals and nutraceutical ingredients, from 1 kg for feasible ingredients.",
      audienceLabel: "Who we work with",
      audiences: [
        "Brand owners",
        "Contract & third-party manufacturers",
        "R&D and formulation labs",
        "Startups and D2C brands",
      ],
      notListed: {
        title: "Your industry not listed?",
        link: { label: "Send an enquiry", href: "/quote" },
      },
    },
  },
  how: {
    eyebrow: "How it works",
    title: "From enquiry to supply,",
    accent: "in four steps.",
    body: "Buying cosmetic, herbal and nutraceutical raw materials should be simple. Share your requirement, review a clear quotation, trial the ingredient and scale up with low-MOQ, repeat supply.",
    image: {
      src: "/images/about/rd-labs-m.webp",
      alt: "Weighing a trial quantity of ingredient powder",
      width: 1860,
      height: 846,
    },
    steps: [
      {
        title: "Share your requirement",
        body: "Ingredient or INCI name, grade, quantity and application.",
      },
      {
        title: "Get a clear quotation",
        body: "Availability, price, specification and lead time for your quantity.",
      },
      { title: "Trial before you commit", body: "Start from 1 kg for feasible ingredients." },
      {
        title: "Supply that scales",
        body: "Regular or bulk orders, consistent from batch to batch.",
      },
    ],
    retired: {
      steps: [
        {
          icon: "requirement",
          title: "Share your requirement",
          body: "Search by ingredient or INCI name, or tell us the grade, quantity and application you need.",
          tags: ["INCI", "Grade", "Quantity"],
          image: "/images/home/step-requirement.webp",
        },
        {
          icon: "quotation",
          title: "Get a clear quotation",
          body: "We confirm availability, pricing, specifications and lead time for your exact quantity.",
          tags: ["Price", "Specs", "Lead time"],
          image: "/images/home/step-quotation.webp",
        },
        {
          icon: "sample",
          title: "Trial before you commit",
          body: "Start with a trial quantity from 1 kg, for feasible ingredients, before you scale up.",
          tags: ["Trial quantity", "From 1 kg"],
          image: "/images/home/step-trial.webp",
        },
        {
          icon: "refresh",
          title: "Supply that scales",
          body: "Move to regular or bulk orders, with consistent quality from batch to batch.",
          tags: ["Repeat orders", "Bulk"],
          image: "/images/home/step-supply.webp",
        },
      ],
      ready: {
        title: "Have a requirement ready?",
        body: "Tell us the ingredient, grade and quantity. A real person replies to every enquiry.",
      },
      search: { label: "Search ingredients", href: "/ingredients" },
    },
  },
  faq: {
    eyebrow: "Questions",
    title: "Ingredient sourcing,",
    accent: "answered.",
    image: {
      src: "/images/home/faq-contact.webp",
      alt: "Talking to the Exinovia team on the phone",
      width: 2124,
      height: 740,
      position: "62% 40%",
    },
    contact: "Still have a question? Talk to our team.",
    seeAll: { label: "See all questions", href: "/faq" },
    tabs: [
      {
        id: "faq-ordering",
        label: "Ordering & MOQ",
        shortLabel: "Ordering",
        items: [
          {
            question: "Can I buy cosmetic raw materials in small quantities?",
            answer:
              "Yes. Exinovia supplies from 1 kg for feasible ingredients, so you can develop, test and launch without committing to 25 kg drums. If an ingredient needs a higher minimum, we tell you upfront in the quotation.",
          },
          {
            question: "What details should I share to get an accurate quotation?",
            answer:
              "Share the ingredient name, INCI or CAS number, the grade or specification you need, quantity per order, expected annual volume, your application and delivery city. The more precise the request, the faster and more accurate the quote.",
          },
          {
            question: "Can I order a trial quantity before buying in bulk?",
            answer:
              "Yes. Start with a trial quantity from 1 kg for feasible ingredients, validate it in your formulation, then move to regular or bulk orders at the same specification.",
          },
          {
            question: "Do you work with startups and D2C brands?",
            answer:
              "Yes. Startups, D2C brands and R&D labs work with us alongside established brand owners and contract manufacturers. Low minimum order quantities make it easier to go from first batch to scale.",
          },
        ],
      },
      {
        id: "faq-quality",
        label: "Quality",
        shortLabel: "Quality",
        items: [
          {
            question: "What does it mean that Exinovia is an ingredient partner?",
            answer:
              "It means one accountable point of contact for a wide range of cosmetic, herbal and nutraceutical ingredients, with consistent quality, specifications shared with every quotation and volumes from 1 kg for feasible ingredients.",
          },
          {
            question: "How do you ensure ingredient quality and consistency?",
            answer:
              "We follow an ISO 9001:2015 certified quality management system and are WHO-GMP compliant. Before you order, we confirm the exact grade and share the product specification, so every batch is bought against an agreed standard.",
          },
          {
            question: "Do you supply ingredients across India?",
            answer:
              "Yes. We supply cosmetic, herbal and nutraceutical ingredients to manufacturers and brands across India. Share your delivery city when you enquire and we will confirm the lead time.",
          },
        ],
      },
      {
        id: "faq-basics",
        label: "Ingredient basics",
        shortLabel: "Basics",
        items: [
          {
            question: "What is an INCI name and why does it matter when buying?",
            answer:
              "INCI (International Nomenclature of Cosmetic Ingredients) is the standard name used on cosmetic labels. Two products with the same INCI name can differ in grade or composition, so share the INCI name together with your specification for an exact match.",
          },
          {
            question: "What is the difference between a herbal extract and an essential oil?",
            answer:
              "Essential oils are concentrated, aromatic oils usually obtained by steam distillation or cold pressing. Herbal extracts draw plant actives into water, glycerin, oil or alcohol, or are dried into powders. They play different roles in a formulation, and we help you choose the right one.",
          },
        ],
      },
    ],
    retired: {
      eyebrow: "FAQ · Ingredient sourcing",
      body: "What formulators, brands and manufacturers ask before buying cosmetic, herbal and nutraceutical raw materials: MOQ, quotations, quality and ingredient basics.",
    },
  },
  cta: {
    title: "Tell us what you need.",
    accent: "We’ll take it from there.",
    body: "Share the ingredient, grade and quantity. A real person replies to every enquiry.",
    image: {
      src: "/images/about/who-we-are.webp",
      alt: "Opening a pouch of ingredient powder",
      width: 2048,
      height: 768,
    },
    search: { label: "Search ingredients", href: "/ingredients" },
    retired: {
      body: "Share the ingredient, grade and quantity. Get a clear quotation for cosmetic, herbal and nutraceutical ingredients, from 1 kg for feasible ingredients.",
    },
  },
} satisfies HomeContent;
