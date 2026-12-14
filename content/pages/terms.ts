import type { LegalPageContent } from "@/lib/content/types";

/**
 * Placeholder until the full terms of use are drafted or approved by the founder's legal adviser.
 * Replace the sections and set `lastUpdated` to the publication date.
 */
export const termsContent = {
  title: "Terms of use",
  lastUpdated: "Being finalised",
  sections: [
    {
      heading: "Our terms are being finalised",
      paragraphs: [
        "The full terms of use for this website are being prepared and will be published on this page.",
      ],
    },
    {
      heading: "Enquiries",
      paragraphs: [
        "Submitting an enquiry through this website does not create an order or a quotation. Availability, grade, specifications, quantity, price and timelines are confirmed only in a quotation from {companyName}.",
      ],
    },
    {
      heading: "Questions",
      paragraphs: ["For any question about these terms, email {companyEmail}."],
    },
  ],
} satisfies LegalPageContent;
