/**
 * The four kinds of customer Exinovia works with. Shown on About ("Built for every stage of your
 * growth") and, on phones, in the Home "Who we help" carousel. `short` is the chip label on phones;
 * `homeFocus` is the longer "Your focus" line the Home carousel uses.
 */
export const audiences = [
  {
    id: "brand-owners",
    name: "Brand owners",
    short: "Brand owners",
    icon: "layers",
    image: "/images/about/brand-owners.webp",
    mobileImage: "/images/about/brand-owners-m.webp",
    imageAlt: "A range of cosmetic bottles, jars and tubes on a pale shelf",
    focus: "Growing an established range",
    homeFocus: "Adding new products to a range without juggling more suppliers.",
    help: "One partner for many ingredients, with the same specification from batch to batch.",
    link: { label: "Explore the catalogue", href: "/ingredients" },
    homeLinks: [
      { label: "Browse catalogue", href: "/ingredients" },
      { label: "Send an enquiry", href: "/quote" },
    ],
  },
  {
    id: "contract-manufacturers",
    name: "Contract & third-party manufacturers",
    short: "Contract manufacturers",
    icon: "refresh",
    image: "/images/about/contract-manufacturers.webp",
    mobileImage: "/images/about/contract-manufacturers-m.webp",
    imageAlt: "Rows of labelled ingredient sample bottles in a laboratory",
    focus: "Sourcing for many client formulations",
    homeFocus: "Sourcing the right grade for many client formulations at once.",
    help: "A wide catalogue, repeat supply at agreed intervals and clear lead times.",
    link: { label: "Send a bulk enquiry", href: "/quote" },
    homeLinks: [
      { label: "Bulk enquiry", href: "/quote" },
      { label: "Browse catalogue", href: "/ingredients" },
    ],
  },
  {
    id: "rd-labs",
    name: "R&D and formulation labs",
    short: "R&D labs",
    icon: "flask-conical",
    image: "/images/about/rd-labs.webp",
    mobileImage: "/images/about/rd-labs-m.webp",
    imageAlt: "A formulator weighing a white powder on a laboratory balance",
    focus: "Testing new actives and bases",
    homeFocus: "Testing new actives and bases before committing to a full batch.",
    help: "Trial quantities from 1 kg for feasible ingredients, with specifications to compare.",
    link: { label: "Request a trial quantity", href: "/quote" },
    homeLinks: [
      { label: "Request a trial", href: "/quote" },
      { label: "Read articles", href: "/blogs" },
    ],
  },
  {
    id: "startups",
    name: "Startups and D2C brands",
    short: "Startups & D2C",
    icon: "test-tube",
    image: "/images/about/startups.webp",
    mobileImage: "/images/about/startups-m.webp",
    imageAlt: "A small product box, a cosmetic jar and a laptop on a desk",
    focus: "Launching first products",
    homeFocus: "Getting a first formula right without buying more than you need.",
    help: "Low minimum orders, practical articles and a real person to guide every enquiry.",
    link: { label: "Read Blogs & Articles", href: "/blogs" },
    homeLinks: [
      { label: "Start with 1 kg", href: "/quote" },
      { label: "Read articles", href: "/blogs" },
    ],
  },
] as const;

export type Audience = (typeof audiences)[number];
