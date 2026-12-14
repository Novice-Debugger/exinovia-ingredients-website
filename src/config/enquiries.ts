import type { FieldDefinition } from "@/lib/forms/fields";

/**
 * Enquiry families from the Website Strategic Blueprint (WS04/WS05): one shared, context-sensitive
 * form engine serves every family. Add or change fields here; client and server validation, form
 * rendering, the team email, the customer acknowledgement and the admin inbox follow automatically.
 */

/** Hidden field that only bots fill in. Submissions with a value are silently dropped. */
export const HONEYPOT_FIELD = "website";

/** Contact block shared by every enquiry. Name is required, plus at least one of email or phone. */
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
    autoComplete: "organization",
    width: "half",
    placeholder: "Optional",
  },
  { name: "email", label: "Email", type: "email", autoComplete: "email", width: "half" },
  {
    name: "phone",
    label: "Phone / WhatsApp",
    type: "tel",
    autoComplete: "tel",
    width: "half",
    placeholder: "+91 98765 43210",
  },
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
    label: "Submit Your Requirements",
    lines: "multiple",
    productContext: "none",
    fields: [
      {
        name: "organisationType",
        label: "Organisation type",
        type: "select",
        width: "half",
        options: [
          "Manufacturer",
          "Contract or private-label manufacturer",
          "Brand owner or start-up",
          "Independent formulator",
          "Research or educational institution",
          "Distributor or reseller",
          "Independent maker",
          "Other",
        ],
      },
      {
        name: "developmentStage",
        label: "Development stage",
        type: "select",
        width: "half",
        options: [
          "Concept & exploration",
          "Research & formulation",
          "Product validation",
          "Commercial launch",
          "Established manufacturing",
          "Expansion & diversification",
        ],
      },
      application,
      deliveryLocation,
      timeline,
      {
        name: "gstin",
        label: "GSTIN",
        type: "text",
        width: "half",
        placeholder: "Optional, for GST invoicing",
        maxLength: 15,
        pattern: {
          regex: "^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][0-9A-Za-z]Z[0-9A-Za-z]$",
          message: "Enter a valid 15-character GSTIN",
        },
      },
      notes,
    ],
    emailTitle: "New multiple-ingredient requirement",
    submitLabel: "Submit Your Requirements",
    successBody:
      "We will review each requirement and respond with the relevant commercial details. This acknowledgement does not confirm availability, pricing or supply.",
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
        label: "Preferred packaging",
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
    fields: [
      { name: "subject", label: "Subject", type: "text", placeholder: "Optional" },
      { name: "message", label: "Message", type: "textarea", required: true },
    ],
    emailTitle: "New website enquiry",
    submitLabel: "Send Message",
    successBody: "We will respond to you as soon as possible.",
  },
} satisfies Record<string, EnquiryKindDefinition>;

export type EnquiryKindId = keyof typeof enquiryKinds;

export function getEnquiryKind(id: string): EnquiryKindDefinition | undefined {
  return Object.hasOwn(enquiryKinds, id) ? enquiryKinds[id as EnquiryKindId] : undefined;
}

/** Lifecycle statuses for the admin inbox (Website Blueprint WS04). */
export const enquiryStatuses = [
  { id: "received", label: "Received" },
  { id: "under_review", label: "Under review" },
  { id: "awaiting_information", label: "Awaiting information" },
  { id: "quotation_issued", label: "Quotation issued" },
  { id: "under_discussion", label: "Under discussion" },
  { id: "converted", label: "Converted" },
  { id: "closed", label: "Closed" },
] as const;

export type EnquiryStatus = (typeof enquiryStatuses)[number]["id"];

/** Submissions allowed per visitor (hashed IP) in the rate-limit window. */
export const enquiryRateLimit = { maxSubmissions: 5, windowMinutes: 10 };

/** Prefix of enquiry references, e.g. EI-ENQ-2026-00001. */
export const enquiryReferencePrefix = "EI-ENQ";
