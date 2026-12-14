import type { FieldDefinition, FieldValues } from "@/lib/forms/fields";

/**
 * Form definitions. Add, remove or reorder fields here; validation (browser and server), rendering
 * and the notification email all follow automatically.
 */

const organisationTypes = [
  "Manufacturer",
  "Contract or private-label manufacturer",
  "Brand owner or start-up",
  "Independent formulator",
  "Research or educational institution",
  "Distributor or reseller",
  "Independent maker",
  "Other",
];

const developmentStages = [
  "Concept & exploration",
  "Research & formulation",
  "Product validation",
  "Commercial launch",
  "Established manufacturing",
  "Expansion & diversification",
];

const contactFields: FieldDefinition[] = [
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
  {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
    autoComplete: "email",
    width: "half",
  },
];

/** Customer details on the "Request a Quotation" page (the ingredient lines come from the requirements list). */
export const quoteFormFields: FieldDefinition[] = [
  ...contactFields,
  {
    name: "phone",
    label: "Phone / WhatsApp",
    type: "tel",
    required: true,
    autoComplete: "tel",
    width: "half",
    placeholder: "+91 98765 43210",
  },
  {
    name: "organisationType",
    label: "Organisation type",
    type: "select",
    width: "half",
    options: organisationTypes,
  },
  {
    name: "developmentStage",
    label: "Development stage",
    type: "select",
    width: "half",
    options: developmentStages,
  },
  {
    name: "application",
    label: "Intended application",
    type: "text",
    width: "half",
    placeholder: "e.g. face serum, cold-process soap",
  },
  {
    name: "deliveryLocation",
    label: "Delivery location",
    type: "text",
    required: true,
    autoComplete: "address-level2",
    width: "half",
    placeholder: "City, state and PIN code",
  },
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
  {
    name: "message",
    label: "Additional details",
    type: "textarea",
    placeholder:
      "Specifications, documentation required (e.g. COA, SDS), timelines or recurring requirements",
  },
];

export interface EnquiryFormDefinition {
  /** Used in the API path: /api/enquiries/<id>. */
  id: string;
  fields: FieldDefinition[];
  /** Heading of the notification email. */
  emailTitle: string;
  /** Subject line of the notification email. */
  subject: (values: FieldValues) => string;
  /** Message shown after a successful submission. */
  successTitle: string;
  successBody: string;
  submitLabel: string;
}

/** General-purpose enquiry forms, served by the single /api/enquiries/[form] endpoint. */
export const enquiryForms = {
  contact: {
    id: "contact",
    fields: [
      ...contactFields,
      {
        name: "phone",
        label: "Phone / WhatsApp",
        type: "tel",
        autoComplete: "tel",
        width: "half",
        placeholder: "Optional",
      },
      { name: "subject", label: "Subject", type: "text", width: "full", placeholder: "Optional" },
      { name: "message", label: "Message", type: "textarea", required: true },
    ],
    emailTitle: "New website enquiry",
    subject: (values) => `Website enquiry: ${values.subject || values.name}`,
    successTitle: "Thank you for connecting with Exinovia Ingredients",
    successBody: "We have received your message and will respond to you by email.",
    submitLabel: "Send message",
  },
  sourcing: {
    id: "sourcing",
    fields: [
      ...contactFields,
      {
        name: "phone",
        label: "Phone / WhatsApp",
        type: "tel",
        required: true,
        autoComplete: "tel",
        width: "half",
      },
      {
        name: "ingredients",
        label: "Ingredient(s) required",
        requiredMessage: "Enter the ingredient(s) you require",
        type: "textarea",
        required: true,
        placeholder: "Ingredient name, INCI or botanical name if known",
      },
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
        requiredMessage: "Enter the required quantity",
        type: "text",
        required: true,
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
      {
        name: "deliveryLocation",
        label: "Delivery location",
        type: "text",
        required: true,
        width: "half",
        placeholder: "City, state and PIN code",
      },
      {
        name: "application",
        label: "Intended application",
        type: "text",
        width: "full",
        placeholder: "Optional",
      },
      {
        name: "message",
        label: "Additional details",
        type: "textarea",
        placeholder: "Timelines, documentation or other requirements",
      },
    ],
    emailTitle: "New custom sourcing requirement",
    subject: (values) =>
      `Sourcing requirement: ${(values.ingredients ?? "").split("\n")[0]?.slice(0, 60)} (${values.name})`,
    successTitle: "Thank you for sharing your sourcing requirement",
    successBody:
      "We will evaluate suitable sourcing possibilities and communicate the available options by email.",
    submitLabel: "Submit requirement",
  },
} satisfies Record<string, EnquiryFormDefinition>;

export type EnquiryFormId = keyof typeof enquiryForms;

export function getEnquiryForm(id: string): EnquiryFormDefinition | undefined {
  return Object.hasOwn(enquiryForms, id) ? enquiryForms[id as EnquiryFormId] : undefined;
}

/** Hidden field that only bots fill in. Submissions with a value are silently dropped. */
export const HONEYPOT_FIELD = "website";
