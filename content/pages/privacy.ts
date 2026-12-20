import type { LegalDocument } from "@/lib/content/info-pages";

/**
 * Plain-English privacy policy for an Indian B2B website that takes enquiries through forms,
 * WhatsApp, phone and email. Standard wording, written with the Digital Personal Data Protection
 * Act, 2023 in mind. TO REVIEW: have the founder's legal adviser review this policy (in particular
 * the retention periods, the response time and the grievance contact) before relying on it, and
 * update `lastUpdated` whenever the text changes.
 */
export const privacyContent = {
  title: "Privacy",
  accent: "policy.",
  crumb: "Privacy policy",
  path: "/privacy",
  description:
    "How Exinovia Ingredients collects, uses, shares and protects the information you give us when you browse the website or send an enquiry.",
  intro:
    "How we collect, use and protect the information you share with us when you visit this website, send an enquiry or contact our team.",
  lastUpdated: "2026-12-20",
  sections: [
    {
      id: "about",
      heading: "About this policy",
      blocks: [
        "This policy explains how {companyName} (“we”, “us”, “our”), a business based in India, handles personal data. It applies to this website, our enquiry and contact forms, and to enquiries you send us by email, phone or WhatsApp.",
        "We collect only what we need to answer your enquiry and do business with you, and we do not sell your personal data.",
      ],
    },
    {
      id: "collect",
      heading: "Information we collect",
      blocks: [
        "We collect information you give us directly:",
        {
          list: [
            "Contact details: your name, email address, phone number, organisation and role.",
            "Enquiry details: the ingredients, grades, quantities and documents you ask about, your application, delivery city or state, and any message you write.",
            "Correspondence: emails, WhatsApp messages and notes of calls with our team.",
            "Business details needed for an order, such as billing and delivery details and your GST number.",
          ],
        },
        "We also receive limited technical information automatically, such as your IP address, browser type, device and the pages you request. Our hosting provider records this in server logs to keep the website running and secure.",
        "Please do not send us sensitive personal data, such as health or financial account details. We do not need it to answer an enquiry.",
      ],
    },
    {
      id: "use",
      heading: "How we use your information",
      blocks: [
        "We use your information to:",
        {
          list: [
            "respond to your enquiry, prepare quotations and follow up on them;",
            "send you an acknowledgement and a copy of your requirements with your enquiry reference number;",
            "process, deliver and invoice orders you place with us;",
            "keep the website secure and prevent spam, fraud and misuse;",
            "understand which pages and ingredients are of interest, so we can improve the website;",
            "meet our legal, tax and accounting obligations.",
          ],
        },
        "We contact you about your enquiry or order. We send other updates only if you have asked for them, and you can ask us to stop at any time.",
      ],
    },
    {
      id: "consent",
      heading: "Your consent",
      blocks: [
        "When you submit a form or contact us, you agree to us using your details for the purpose you contacted us about. Where a form asks for your consent, the box is never ticked in advance.",
        "You can withdraw your consent at any time by writing to [{companyEmail}](mailto:{companyEmail}). This does not affect anything we did before you withdrew it, and we may need to keep some records where the law requires.",
      ],
    },
    {
      id: "sharing",
      heading: "Who we share it with",
      blocks: [
        "We share personal data only where needed, and only with:",
        {
          list: [
            "service providers who run our website, database and email on our behalf, under terms that require them to protect it;",
            "delivery and logistics partners, to dispatch your order;",
            "our professional advisers, such as accountants and lawyers;",
            "government or regulatory authorities, where the law requires us to.",
          ],
        },
        "If you contact us on WhatsApp, your messages are also handled under WhatsApp’s own privacy policy. Some of our service providers may store data on servers outside India; where they do, we use providers that apply appropriate safeguards.",
      ],
    },
    {
      id: "cookies",
      heading: "Cookies, local storage and analytics",
      blocks: [
        "This website does not use advertising or tracking cookies. Your enquiry list is saved in your own browser’s local storage, so it is still there when you return; it is sent to us only when you submit an enquiry. You can remove ingredients from it at any time, or clear it through your browser settings.",
        "We do not currently use third-party analytics. If we introduce analytics or any non-essential cookies, we will update this policy and, where required, ask for your consent first.",
      ],
    },
    {
      id: "retention",
      heading: "How long we keep it",
      blocks: [
        "We keep personal data only for as long as we need it:",
        {
          list: [
            "Enquiries that do not lead to an order are kept for up to three years after our last contact, so we can answer follow-up questions, then deleted or anonymised.",
            "Records of orders, invoices and payments are kept for as long as Indian tax and accounting law requires.",
            "Server logs are kept for a short period for security, then deleted.",
          ],
        },
      ],
    },
    {
      id: "security",
      heading: "How we protect it",
      blocks: [
        "We use reasonable technical and organisational safeguards, including encrypted connections (HTTPS) and restricted access to enquiry records. No method of storing or sending data is completely secure, but we work to protect your information and will act promptly if a problem occurs, including telling you and the authorities where the law requires.",
      ],
    },
    {
      id: "rights",
      heading: "Your rights",
      blocks: [
        "Subject to applicable Indian law, you can ask us to:",
        {
          list: [
            "tell you what personal data we hold about you and how we use it;",
            "correct, complete or update it;",
            "erase it, where we no longer need it or are not required by law to keep it;",
            "stop using it for a purpose you previously agreed to.",
          ],
        },
        "To make a request or raise a concern, email [{companyEmail}](mailto:{companyEmail}) with “Privacy” in the subject line. We may need to confirm your identity first, and we aim to respond within 30 days. If you are not satisfied with our response, you may complain to the Data Protection Board of India.",
      ],
    },
    {
      id: "other",
      heading: "Other websites and children",
      blocks: [
        "This website links to our social media pages and to WhatsApp. Those services have their own privacy policies, which we do not control.",
        "This website is meant for businesses and professionals. It is not directed at children, and we do not knowingly collect personal data from anyone under 18.",
      ],
    },
    {
      id: "changes",
      heading: "Changes to this policy",
      blocks: [
        "We may update this policy from time to time. The date at the top of this page shows when it was last changed. Significant changes will be highlighted on this page.",
      ],
    },
    {
      id: "contact",
      heading: "Contact us",
      blocks: [
        "For any question about this policy or your personal data, email [{companyEmail}](mailto:{companyEmail}). You can also read our [terms of use](/terms).",
      ],
    },
  ],
} satisfies LegalDocument;
