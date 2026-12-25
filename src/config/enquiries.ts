import type { FieldDefinition } from "@/lib/forms/fields";

/**
 * Enquiry families from the Website Strategic Blueprint (WS04/WS05): one shared, context-sensitive
 * form engine serves every family. Add or change fields here; client and server validation, form
 * rendering, the team email, the customer acknowledgement and the admin inbox follow automatically.
 */

/** Hidden field that only bots fill in. Submissions with a value are silently dropped. */
export const HONEYPOT_FIELD = "website";

/**
 * Contact block shared by every enquiry. Name is always required, plus at least one of email or
 * phone; a kind can require more through `contactRequired`.
 */
export const contactFields: FieldDefinition[] = [
  {
    name: "name",
    label: "Full name",
    type: "text",
    required: true,
    autoComplete: "name",
    width: "half",
  },
  {
    name: "organisation",
    label: "Organisation",
    type: "text",
    requiredMessage: "Enter your company or brand name",
    autoComplete: "organization",
    width: "half",
    placeholder: "Company or brand name",
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    requiredMessage: "Enter your email address",
    autoComplete: "email",
    width: "half",
    placeholder: "name@company.com",
  },
  {
    name: "phone",
    label: "Phone / WhatsApp",
    type: "tel",
    requiredMessage: "Enter your phone number",
    autoComplete: "tel",
    width: "half",
    placeholder: "98765 43210",
  },
];

/** Contact fields a kind may make mandatory (the name always is). */
export type ContactFieldName = "organisation" | "email" | "phone";

/** Dialling code shown in front of phone fields and added to numbers typed without one. */
export const defaultDialCode = "+91";

/** Consent to be contacted: a single required tick box, unticked until the customer ticks it. */
function consentField(text: string): FieldDefinition {
  return {
    name: "consent",
    label: "Consent",
    type: "checkboxes",
    required: true,
    requiredMessage: "Tick the box to agree to be contacted",
    options: [text],
  };
}

/** Industries offered on the enquiry form, in the catalogue's order. */
export const enquiryIndustries = [
  "Cosmetics & personal care",
  "Nutraceuticals & supplements",
  "Pharmaceuticals",
  "Ayurvedic & herbal",
  "Food & beverage",
  "Animal & pet nutrition",
  "Home care",
  "Aromatherapy & fragrance",
  "Research & development",
  "Other",
];

export const contactRule = {
  oneOf: ["email", "phone"] as const,
  message: "Enter an email address or a phone number so that we can respond.",
};

const deliveryLocation: FieldDefinition = {
  name: "deliveryLocation",
  label: "Delivery location",
  type: "text",
  autoComplete: "address-level2",
  width: "half",
  placeholder: "City, state and PIN code",
};
const application: FieldDefinition = {
  name: "application",
  label: "Intended application",
  type: "text",
  width: "half",
  placeholder: "e.g. face serum, cold-process soap",
};
const timeline: FieldDefinition = {
  name: "timeline",
  label: "Timeline",
  type: "text",
  width: "half",
  placeholder: "e.g. within 4 weeks, recurring monthly",
};
const notes: FieldDefinition = {
  name: "message",
  label: "Additional details",
  type: "textarea",
  placeholder: "Specifications, documentation required or other details",
};
const ingredientsText: FieldDefinition = {
  name: "ingredients",
  label: "Ingredient(s)",
  type: "textarea",
  required: true,
  requiredMessage: "Enter the ingredient(s) you require",
  omitWithProduct: true,
  placeholder: "Ingredient name, INCI or botanical name if known",
};

/** Where an enquiry's ingredient information comes from. */
export type LineMode =
  /** No ingredient lines (contact, custom sourcing). */
  | "none"
  /** One line for the product the enquiry was started from (direct RFQ). */
  | "product"
  /** Repeatable ingredient rows and/or a pasted list. */
  | "multiple";

export interface EnquiryKindDefinition {
  id: string;
  /** Enquiry family code from the Website Blueprint (RF01–RF05); contact is separate. */
  family: string;
  label: string;
  lines: LineMode;
  /** Whether the enquiry is tied to a catalogue product shown on the page. */
  productContext: "required" | "optional" | "none";
  /** Contact fields this kind requires in addition to the name. */
  contactRequired?: readonly ContactFieldName[];
  fields: FieldDefinition[];
  emailTitle: string;
  submitLabel: string;
  successBody: string;
}

export const enquiryKinds = {
  rfq: {
    id: "rfq",
    family: "RF01",
    label: "Request a Quotation",
    lines: "product",
    productContext: "required",
    fields: [application, deliveryLocation, timeline, notes],
    emailTitle: "New quotation request",
    submitLabel: "Request a Quotation",
    successBody:
      "We will review your requirement and respond with the relevant commercial details. This acknowledgement does not confirm availability, pricing or supply.",
  },
  requirements: {
    id: "requirements",
    family: "RF02",
    label: "Send an enquiry",
    lines: "multiple",
    productContext: "none",
    contactRequired: ["organisation", "email", "phone"],
    fields: [
      {
        name: "need",
        label: "What do you need?",
        type: "select",
        required: true,
        requiredMessage: "Choose what you need",
        options: ["Trial quantity", "Regular supply", "Bulk order"],
      },
      {
        name: "industry",
        label: "Industry",
        type: "select",
        width: "half",
        required: true,
        requiredMessage: "Choose your industry",
        placeholder: "Choose an industry",
        options: enquiryIndustries,
      },
      {
        name: "timeline",
        label: "When do you need it?",
        type: "select",
        width: "half",
        required: true,
        requiredMessage: "Choose when you need it",
        placeholder: "Choose a timeframe",
        options: [
          "As soon as possible",
          "Within 2 weeks",
          "Within 1 month",
          "Within 3 months",
          "Just exploring",
        ],
      },
      {
        ...application,
        label: "Product or application",
        placeholder: "e.g. brightening face serum",
      },
      {
        ...deliveryLocation,
        label: "Delivery city",
        required: true,
        requiredMessage: "Enter the city for delivery",
        placeholder: "e.g. Ahmedabad",
      },
      {
        name: "gstin",
        label: "GSTIN",
        type: "text",
        width: "half",
        placeholder: "For invoicing",
        maxLength: 15,
        pattern: {
          regex: "^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][0-9A-Za-z]Z[0-9A-Za-z]$",
          message: "Enter a valid 15-character GSTIN",
        },
      },
      {
        ...notes,
        label: "Anything else we should know?",
        placeholder: "Target specification, documents needed, preferred dispatch…",
      },
      consentField(
        "I agree to be contacted by Exinovia Ingredients about this enquiry. We never share your details.",
      ),
    ],
    emailTitle: "New enquiry",
    submitLabel: "Send enquiry",
    successBody:
      "We will review each requirement and respond with availability, pricing, specification and lead time. This acknowledgement does not confirm availability, pricing or supply.",
  },
  sourcing: {
    id: "sourcing",
    family: "RF03",
    label: "Custom Ingredient Sourcing",
    lines: "none",
    productContext: "none",
    fields: [
      ingredientsText,
      {
        name: "specification",
        label: "Grade or specification",
        type: "text",
        width: "half",
        placeholder: "If applicable",
      },
      {
        name: "quantity",
        label: "Required quantity",
        type: "text",
        width: "half",
        placeholder: "e.g. 2 kg trial, then 50 kg monthly",
      },
      {
        name: "packaging",
        label: "Preferred pack size",
        type: "text",
        width: "half",
        placeholder: "If any",
      },
      deliveryLocation,
      application,
      timeline,
      notes,
    ],
    emailTitle: "New custom sourcing requirement",
    submitLabel: "Submit Sourcing Requirement",
    successBody:
      "We will evaluate suitable sourcing possibilities and communicate the available options. This acknowledgement does not confirm availability or supply.",
  },
  sample: {
    id: "sample",
    family: "RF04",
    label: "Sample & Development Requirements",
    lines: "none",
    productContext: "optional",
    fields: [
      ingredientsText,
      {
        name: "purpose",
        label: "Purpose",
        type: "select",
        width: "half",
        options: ["Evaluation", "Formulation trial", "Pilot or scale-up", "Other"],
      },
      {
        name: "sampleQuantity",
        label: "Sample quantity",
        type: "text",
        width: "half",
        placeholder: "e.g. 100 g",
      },
      application,
      deliveryLocation,
      notes,
    ],
    emailTitle: "New sample & development requirement",
    submitLabel: "Discuss Your Sample Requirements",
    successBody:
      "We will review your sample requirement and confirm the feasible options, including any applicable charges.",
  },
  documentation: {
    id: "documentation",
    family: "RF05",
    label: "Request Product Documentation",
    lines: "none",
    productContext: "optional",
    fields: [
      ingredientsText,
      {
        name: "documents",
        label: "Documents required",
        type: "checkboxes",
        required: true,
        requiredMessage: "Select at least one document",
        options: [
          "Product information / technical data sheet (TDS)",
          "Safety data sheet (SDS)",
          "Certificate of analysis (CoA)",
          "Other declaration",
        ],
      },
      { name: "grade", label: "Grade", type: "text", width: "half", placeholder: "If applicable" },
      notes,
    ],
    emailTitle: "New documentation request",
    submitLabel: "Request Product Documentation",
    successBody:
      "We will confirm which documents are available for this ingredient and share them where appropriate.",
  },
  contact: {
    id: "contact",
    family: "CONTACT",
    label: "Connect with Exinovia",
    lines: "none",
    productContext: "none",
    contactRequired: ["email"],
    fields: [
      {
        name: "topic",
        label: "Topic",
        type: "select",
        required: true,
        requiredMessage: "Choose a topic",
        options: [
          "General question",
          "Ingredient information",
          "Documentation (TDS, SDS, CoA)",
          "Existing order",
          "Partnership",
          "Feedback",
          "Something else",
        ],
      },
      {
        name: "message",
        label: "Message",
        type: "textarea",
        required: true,
        requiredMessage: "Enter your message",
        placeholder: "How can we help?",
      },
      consentField("I agree to be contacted by Exinovia Ingredients about my message."),
    ],
    emailTitle: "New website enquiry",
    submitLabel: "Send message",
    successBody: "We will respond to you as soon as possible.",
  },
} satisfies Record<string, EnquiryKindDefinition>;

export type EnquiryKindId = keyof typeof enquiryKinds;

export function getEnquiryKind(id: string): EnquiryKindDefinition | undefined {
  return Object.hasOwn(enquiryKinds, id) ? enquiryKinds[id as EnquiryKindId] : undefined;
}

/**
 * Stages of a registered enquiry in the CRM. Potential enquiries (emails not registered yet) have
 * no code and live apart, so they are not a stage here.
 */
export const enquiryStatuses = [
  { id: "registered", label: "Registered" },
  { id: "sourcing", label: "Sourcing" },
  { id: "quoted", label: "Quoted to buyer" },
  { id: "won", label: "Won" },
  { id: "lost", label: "Lost" },
] as const;

/** Labels of the statuses used before the CRM, still found in older timeline entries. */
export const legacyStatusLabels: Record<string, string> = {
  received: "Received",
  under_review: "Under review",
  awaiting_information: "Awaiting information",
  quotation_issued: "Quotation issued",
  under_discussion: "Under discussion",
  converted: "Converted",
  closed: "Closed",
};

export type EnquiryStatus = (typeof enquiryStatuses)[number]["id"];

/** Submissions allowed per visitor (hashed IP) in the rate-limit window. */
export const enquiryRateLimit = { maxSubmissions: 5, windowMinutes: 10 };

/** Prefix of enquiry references, e.g. EI-ENQ-2026-10001. */
export const enquiryReferencePrefix = "EI-ENQ";
