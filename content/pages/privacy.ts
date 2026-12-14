import type { LegalPageContent } from "@/lib/content/types";

/** Plain-language privacy notice. Have it reviewed before launch. */
export const privacyContent = {
  title: "Privacy policy",
  lastUpdated: "2026-12-12",
  sections: [
    {
      heading: "What we collect",
      paragraphs: [
        "When you request a quotation, submit a sourcing requirement or send us a message, we collect the details you enter in the form, such as your name, email address, phone number, organisation, delivery location and the ingredients you are interested in.",
        "Your requirements list is stored only in your own browser until you submit it.",
      ],
    },
    {
      heading: "How we use it",
      paragraphs: [
        "We use your details only to respond to your request, prepare and follow up on quotations, and process orders you place with us. We do not sell your information.",
      ],
    },
    {
      heading: "Contact",
      paragraphs: [
        "To ask about, correct or delete the information you have shared with us, email {companyEmail}.",
      ],
    },
  ],
} satisfies LegalPageContent;
