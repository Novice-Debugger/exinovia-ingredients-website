import type { FaqGroup } from "@/lib/content/info-pages";

/**
 * FAQ page copy, grouped by topic. Answers may use content tokens ({companyName}, {companyEmail}).
 * Every question here is shown on the page and included in the FAQPage structured data.
 */
export const faqPage = {
  title: "Frequently asked",
  accent: "questions.",
  description:
    "Answers about ordering from 1 kg for feasible ingredients, quotations, specifications, samples, delivery across India, payment and enquiry reference numbers.",
  intro:
    "Ordering, quotations, specifications, samples, delivery and payment: what formulators and brands usually ask before they send an enquiry.",
  groups: [
    {
      id: "ordering",
      title: "Ordering and quantities",
      items: [
        {
          question: "What is the minimum order quantity?",
          answer:
            "We supply from 1 kg for feasible ingredients. Some ingredients have a higher minimum because of how they are packed or handled; if so, we tell you upfront in the quotation.",
        },
        {
          question: "Can I start with a trial quantity and order more later?",
          answer:
            "Yes. You can order a trial quantity from 1 kg for feasible ingredients, validate it in your formulation, then move to regular or larger orders at the same specification.",
        },
        {
          question: "Can I ask for an ingredient that is not in the catalogue?",
          answer:
            "Yes. Our catalogue keeps growing. Share the ingredient name, INCI name or CAS number with the grade, specification and quantity you need, and we will check whether we can supply it.",
        },
        {
          question: "Does a catalogue listing confirm availability?",
          answer:
            "No. A listing shows an ingredient we can quote for. Availability, grade, specification, quantity and packaging are confirmed in each quotation.",
        },
      ],
    },
    {
      id: "quotations",
      title: "Quotations and pricing",
      items: [
        {
          question: "How do I request a quotation?",
          answer:
            "Add the ingredients you need to your enquiry list, set the grade and quantity for each, and send the list with your contact and delivery details. You can also email {companyEmail}, call us or send a WhatsApp message.",
        },
        {
          question: "Why are prices not shown on the website?",
          answer:
            "Prices depend on grade, specification, quantity, packaging and current availability. A quotation gives you accurate commercial terms for your specific requirement.",
        },
        {
          question: "What details help you quote accurately?",
          answer:
            "The ingredient name, INCI or CAS number, the grade or specification you need, quantity per order, expected annual volume, your application and the delivery city. The more precise the request, the faster and more accurate the quotation.",
        },
        {
          question: "Is a quotation a confirmed order?",
          answer:
            "No. A quotation sets out the price, grade, specification, quantity, packaging, delivery and payment terms, and how long it is valid. Supply is agreed only when you accept the quotation and we confirm the order in writing.",
        },
      ],
    },
    {
      id: "documents",
      title: "Specifications and documents",
      items: [
        {
          question: "Will I receive a specification and certificate of analysis?",
          answer:
            "Yes. The product specification is shared with the quotation, together with a certificate of analysis (COA) where one is available for that grade, so you can check the ingredient before you order.",
        },
        {
          question: "Can you match the specification I already use?",
          answer:
            "Share your specification or the parameters that matter to you, such as assay, purity or particle size. We will confirm whether we can match it, or tell you the closest grade we can offer.",
        },
        {
          question: "Can I request other documents, such as a safety data sheet?",
          answer:
            "Yes. Mention the documents you need, such as a safety data sheet (SDS) or technical data sheet, when you send your enquiry. We will confirm what is available for each ingredient.",
        },
      ],
    },
    {
      id: "samples",
      title: "Samples and trials",
      items: [
        {
          question: "Can I get a sample before ordering?",
          answer:
            "For many ingredients the simplest route is a trial order from 1 kg for feasible ingredients. Where a smaller sample can be arranged, we will confirm this and any charges in our reply. Mention that you need a sample when you enquire.",
        },
        {
          question: "Will later orders match the trial quantity?",
          answer:
            "Each order is quoted against an agreed specification, so you can reorder the grade you validated. If a specification ever changes, we tell you before you confirm the order.",
        },
      ],
    },
    {
      id: "delivery-payment",
      title: "Delivery and payment",
      items: [
        {
          question: "Do you deliver across India?",
          answer:
            "Yes. We supply formulators, brands and businesses across India. Share your delivery city when you enquire, and the dispatch arrangements, lead time and any delivery charges are set out in your quotation.",
        },
        {
          question: "How does payment work?",
          answer:
            "Payment terms and accepted payment methods are set out in your quotation and confirmed before supply. Every order is invoiced with GST as applicable.",
        },
      ],
    },
    {
      id: "enquiries",
      title: "Enquiries and reference numbers",
      items: [
        {
          question: "What happens after I send an enquiry?",
          answer:
            "You receive an enquiry reference number straight away, and a copy of your requirements by email. Our team reviews your requirements, contacts you if anything needs clarifying, then sends a quotation. Nothing is ordered until you accept the quotation and we confirm the order.",
        },
        {
          question: "What is an enquiry reference number?",
          answer:
            "Every enquiry gets a unique reference, such as EI-ENQ-2026-10001. Quote it whenever you email, call or message us about that enquiry, so we can find your requirements quickly.",
        },
        {
          question: "Can I add details after sending an enquiry?",
          answer:
            "Yes. Reply to the confirmation email or write to {companyEmail}, quoting your enquiry reference, and we will update your requirements before we quote.",
        },
        {
          question: "Can I enquire on WhatsApp or by phone?",
          answer:
            "Yes. Call or message us on WhatsApp using the number on this page. For several ingredients, the enquiry form or email keeps every grade and quantity in one place.",
        },
      ],
    },
  ],
} satisfies {
  title: string;
  accent: string;
  description: string;
  intro: string;
  groups: FaqGroup[];
};
