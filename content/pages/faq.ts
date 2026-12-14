import type { FaqItem } from "@/lib/content/types";

export const faqContent = [
  {
    question: "What quantities can I request?",
    answer:
      "Quantities are customisable, from formulation trials and product sampling to commercial-scale supply. Share the quantity you need and we will confirm the feasible options for each ingredient in your quotation.",
  },
  {
    question: "Can packaging be customised?",
    answer:
      "Yes, where feasible. Tell us your preferred packaging configuration, for example a number of smaller packs rather than a single container, and we will evaluate it against the ingredient's handling and storage requirements.",
  },
  {
    question: "How do I request a quotation?",
    answer:
      "Add the ingredients you need to your requirements list, specify the grade, quantity and packaging for each, and submit the list with your contact and delivery details. You can also email {companyEmail}.",
  },
  {
    question: "Why are prices not shown on the website?",
    answer:
      "Ingredient pricing depends on grade, specification, quantity, packaging and current availability. A quotation gives you accurate commercial details for your specific requirement.",
  },
  {
    question: "Can you source an ingredient that is not in the catalogue?",
    answer:
      "We can evaluate custom sourcing requirements. Share the ingredient, specification and quantity through the custom sourcing page, and we will communicate the available options.",
  },
  {
    question: "Do you provide product documentation?",
    answer:
      "Please mention the documents you require, such as a certificate of analysis or safety data sheet, when submitting your requirement. We will confirm what is available for each ingredient.",
  },
  {
    question: "Does a catalogue listing confirm availability?",
    answer:
      "No. Catalogue listings indicate ingredients available for evaluation. Availability, grade, specifications, quantity and packaging are confirmed in each quotation.",
  },
  {
    question: "How do payment and delivery work?",
    answer:
      "Payment terms, dispatch arrangements and applicable charges are set out in your quotation and confirmed before supply.",
  },
] satisfies FaqItem[];
