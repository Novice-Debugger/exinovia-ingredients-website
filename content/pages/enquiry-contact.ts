/**
 * Wording for the enquiry page (/quote) and the contact page (/contact), 2026 design. Field labels,
 * options and validation messages live in `src/config/enquiries.ts`.
 */

/** Shown beside the enquiry form and again on the thank-you screen. */
export const nextSteps = [
  { title: "We review your enquiry", body: "A real person reads every request." },
  {
    title: "We confirm the details",
    body: "Availability, pricing, specification and lead time for your quantities.",
  },
  {
    title: "You decide",
    body: "Start with a trial from 1 kg for feasible ingredients, then scale.",
  },
];

export const enquiryPage = {
  breadcrumb: "Send an enquiry",
  seoTitle: "Send an Enquiry | Ingredients from 1 kg | Exinovia Ingredients",
  seoDescription:
    "Send one enquiry for all the ingredients you need. Tell us quantities and application, and a real person replies with availability, pricing, specification and lead time.",
  title: "Send an enquiry.",
  titleAccent: "We’ll take it from there.",
  intro:
    "Tell us the ingredients, quantities and application. A real person replies to every enquiry with availability, pricing, specification and lead time.",
  badges: [
    "From 1 kg for feasible ingredients",
    "ISO 9001:2015 certified",
    "WHO-GMP compliant",
    "Supply across India",
  ],
  steps: {
    ingredients: {
      title: "Ingredients in your enquiry",
      intro: "Added from the catalogue. Set a quantity for each.",
      introMobile: "Set a quantity for each. From 1 kg for feasible ingredients.",
      addLabel: "Add another ingredient: name, INCI or CAS number",
      addLabelMobile: "Add ingredient, INCI or CAS",
      addHint:
        "Not in the catalogue? Type the ingredient name, INCI or CAS number and we’ll check availability.",
      empty: "Your enquiry list is empty. Add an ingredient below or",
      emptyLink: "browse the catalogue",
    },
    requirement: { title: "Your requirement" },
    details: { title: "Your details" },
  },
  /** Descriptions under the options of "What do you need?". */
  needDescriptions: {
    "Trial quantity": "From 1 kg, for feasible ingredients",
    "Regular supply": "Repeat orders at agreed intervals",
    "Bulk order": "Larger one-time volumes",
  } as Record<string, string>,
  privacyNote: "Your details are used only to respond to this enquiry.",
  summary: {
    title: "Enquiry summary",
    ingredients: "ingredients",
    total: "total quantity",
    nextTitle: "What happens next",
  },
  talk: { title: "Prefer to talk?" },
  done: {
    title: "Thank you, your enquiry is in.",
    copySent: "A copy has been sent to your email.",
    reply: "Our team will get back to you with availability, pricing, specification and lead time.",
    browse: "Continue browsing",
    articles: "Read Blogs & Articles",
    imageAlt: "A phone call in progress, beside a notebook and an ingredient sample jar",
  },
};

export const contactPage = {
  breadcrumb: "Contact Us",
  eyebrow: "Contact us",
  title: "Let’s talk",
  titleAccent: "ingredients.",
  intro:
    "Questions about an ingredient, your order or working with us? Call, email or send a message. A real person replies to every enquiry.",
  cards: {
    call: { label: "Call us", note: "Speak to our team directly" },
    email: { label: "Email us", note: "We reply to every email" },
    enquiry: {
      label: "Need a quotation?",
      title: "Send an enquiry",
      note: "Ingredients, quantities, one quote",
    },
  },
  form: {
    title: "Send us a message",
    intro: "For general questions, partnerships or feedback. For quotations, use",
    introLink: "Send an enquiry",
    privacyNote: "We never share your details.",
    doneTitle: "Thank you, your message is in.",
    doneBody: "A real person will reply as soon as possible.",
    another: "Send another message",
  },
  details: {
    title: "Business details",
    website: { label: "www.exinovia.com", href: "https://www.exinovia.com" },
    whatsapp: "Message us on WhatsApp",
    follow: "Follow us",
  },
  quickAnswers: {
    title: "Quick answers",
    items: [
      {
        question: "Minimum order?",
        answer: "From 1 kg for feasible ingredients.",
        href: "/faq",
      },
      {
        question: "Where do you supply?",
        answer: "Manufacturers and brands across India.",
        href: "/faq",
      },
      {
        question: "Looking for an ingredient?",
        answer: "Search the catalogue by name, INCI or CAS.",
        href: "/ingredients",
      },
    ],
  },
};
