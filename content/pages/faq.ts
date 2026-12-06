import type { FaqItem } from "@/lib/content/types";

export const faqContent = [
  {
    question: "What is the minimum order quantity?",
    answer:
      "You can request any quantity from {minimumOrder} upwards. That's small enough to test a new formulation, and we also supply bulk quantities for production.",
  },
  {
    question: "How do I get a price?",
    answer:
      "Add the products you need to your quote list, choose the grade and quantity for each, and submit the request with your contact details. We reply {responseTime} with prices, availability and delivery details.",
  },
  {
    question: "Why aren't prices shown on the website?",
    answer:
      "Raw material prices change with the market and depend on grade, quantity and packing. A quote gives you an accurate, current price for exactly what you need.",
  },
  {
    question: "Does it cost anything to request a quote?",
    answer: "No. Quotes are free and there is no obligation to buy.",
  },
  {
    question: "Can I ask for an ingredient that isn't listed?",
    answer:
      "Yes. On the quote page you can add a custom item with any name and quantity, or contact us directly and we'll let you know if we can source it.",
  },
  {
    question: "Can I get documents such as a COA or MSDS?",
    answer:
      "Mention the documents you need in the notes of your quote request and we'll confirm what is available for each product.",
  },
  {
    question: "How do payment and delivery work?",
    answer:
      "Once you accept a quote, we share payment and dispatch details. Delivery charges depend on your location and are included in your quote.",
  },
] satisfies FaqItem[];
