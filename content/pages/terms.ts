import type { LegalDocument } from "@/lib/content/info-pages";

/**
 * Plain-English terms of use for the website. Standard wording for an Indian B2B ingredient
 * supplier's website. TO REVIEW: have the founder's legal adviser review these terms before relying
 * on them; in particular, the adviser may want to name the city whose courts have jurisdiction
 * (the site itself names India only). Update `lastUpdated` whenever the text changes.
 */
export const termsContent = {
  title: "Terms of",
  accent: "use.",
  crumb: "Terms of use",
  path: "/terms",
  description:
    "The terms for using the Exinovia Ingredients website, including how enquiries and quotations work, product information, intellectual property and governing law.",
  intro:
    "The terms that apply when you use this website and send us an enquiry. Please read them together with our privacy policy.",
  lastUpdated: "2026-12-20",
  sections: [
    {
      id: "about",
      heading: "About these terms",
      blocks: [
        "This website is operated by {companyName} (“we”, “us”, “our”), a business based in India. By using the website you accept these terms. If you do not agree with them, please do not use the website.",
        "The website is intended for businesses and professionals, such as formulators, brands and their purchasing teams.",
      ],
    },
    {
      id: "use",
      heading: "Using this website",
      blocks: [
        "You may use the website to learn about our ingredients and to send us enquiries. When you use it, you agree not to:",
        {
          list: [
            "use it for any unlawful purpose or in breach of these terms;",
            "submit enquiries with false or misleading information, or on behalf of someone without their permission;",
            "try to gain unauthorised access to the website, its servers or the data it holds;",
            "upload or send viruses or any other harmful code;",
            "copy or extract content from the website in bulk, including by automated means, without our written permission.",
          ],
        },
      ],
    },
    {
      id: "enquiries",
      heading: "Enquiries and quotations",
      blocks: [
        "An enquiry sent through this website, by email, by phone or on WhatsApp is a request for information. It is not an order, and it does not oblige you or us to buy or supply anything. The enquiry reference number confirms only that we have received your enquiry.",
        "A quotation sets out the ingredient, grade, specification, quantity, packaging, price, delivery and payment terms, and how long it is valid. A quotation is not binding until you accept it and we confirm the order in writing. We may decline any enquiry or order.",
        "Supply is governed by the terms in the quotation and order confirmation. Where they differ from these website terms, the quotation and order confirmation take precedence.",
      ],
    },
    {
      id: "product-information",
      heading: "Product information",
      blocks: [
        "Ingredient descriptions, INCI names, CAS numbers, typical specifications, applications and articles on this website are general information and are indicative only. They do not form part of any contract and are not professional, technical or regulatory advice.",
        "The specification and documents shared with your quotation are the reference for what is supplied. A catalogue listing does not confirm that an ingredient is available.",
        "You are responsible for checking that an ingredient is suitable for your intended use, and for making sure your finished products, their labelling and any claims made about them meet the laws and standards that apply to them.",
      ],
    },
    {
      id: "intellectual-property",
      heading: "Intellectual property",
      blocks: [
        "The website and its content, including text, images, graphics, the Exinovia name and logo, and the design of the website, belong to us or are used with permission. You may view, download and print pages for your own internal business use. You may not copy, publish or use the content for any other purpose without our written permission.",
        "Other names and trademarks shown on the website belong to their respective owners.",
      ],
    },
    {
      id: "links",
      heading: "Links to other websites",
      blocks: [
        "The website links to other services, such as our social media pages and WhatsApp. We do not control those services and are not responsible for their content or how they handle your information.",
      ],
    },
    {
      id: "availability",
      heading: "Availability of the website",
      blocks: [
        "We work to keep the website accurate and available, but we do not guarantee that it will always be available, uninterrupted or free from errors. We may change, suspend or withdraw any part of it, including the catalogue, without notice.",
      ],
    },
    {
      id: "liability",
      heading: "Limitation of liability",
      blocks: [
        "The website is provided “as is”. To the extent permitted by law, we are not liable for any loss or damage arising from your use of, or inability to use, the website or from relying on its content, including any indirect or consequential loss, or loss of profit, business or data.",
        "Nothing in these terms limits any liability that cannot be limited under applicable law. Our responsibilities for ingredients we supply are set out in the quotation and order confirmation.",
      ],
    },
    {
      id: "privacy",
      heading: "Privacy",
      blocks: [
        "We handle the personal data you share with us as described in our [privacy policy](/privacy).",
      ],
    },
    {
      id: "changes",
      heading: "Changes to these terms",
      blocks: [
        "We may update these terms from time to time. The date at the top of this page shows when they were last changed. The version published when you use the website applies.",
      ],
    },
    {
      id: "law",
      heading: "Governing law",
      blocks: [
        "These terms are governed by the laws of India. Any dispute relating to them or to the website is subject to the exclusive jurisdiction of the courts of India.",
      ],
    },
    {
      id: "contact",
      heading: "Contact us",
      blocks: [
        "For any question about these terms, email [{companyEmail}](mailto:{companyEmail}).",
      ],
    },
  ],
} satisfies LegalDocument;
