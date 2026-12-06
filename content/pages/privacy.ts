import type { LegalPageContent } from "@/lib/content/types";

/** Plain-language privacy notice. Have it reviewed before launch. */
export const privacyContent = {
  title: "Privacy policy",
  lastUpdated: "2026-12-06",
  sections: [
    {
      heading: "What we collect",
      paragraphs: [
        "When you request a quote or send us a message, we collect the details you enter in the form, such as your name, email address, phone number, company, location and the products you're interested in.",
        "Your quote list is stored only in your own browser until you submit it.",
      ],
    },
    {
      heading: "How we use it",
      paragraphs: [
        "We use your details only to respond to your request, prepare and follow up on quotes, and process orders you place with us. We do not sell your information.",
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
