import type { FieldDefinition } from "@/lib/forms/fields";

/**
 * Form definitions. Add, remove or reorder fields here; validation, rendering and the
 * notification email all follow automatically.
 */

export const quoteFormFields: FieldDefinition[] = [
  {
    name: "name",
    label: "Full name",
    type: "text",
    required: true,
    autoComplete: "name",
    width: "half",
  },
  {
    name: "company",
    label: "Company / brand",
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
    name: "customerType",
    label: "I am a…",
    type: "select",
    width: "half",
    options: [
      "D2C / skincare brand",
      "Home / hobby soap maker",
      "Manufacturer / formulator",
      "Retailer / reseller",
      "Other",
    ],
  },
  {
    name: "city",
    label: "Delivery city & PIN code",
    type: "text",
    required: true,
    autoComplete: "address-level2",
    width: "half",
    placeholder: "e.g. Vadodara 390007",
  },
  {
    name: "gstin",
    label: "GSTIN",
    type: "text",
    width: "half",
    placeholder: "Optional, for a GST invoice",
    maxLength: 15,
    pattern: {
      regex: "^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][0-9A-Za-z]Z[0-9A-Za-z]$",
      message: "Enter a valid 15-character GSTIN",
    },
  },
  {
    name: "message",
    label: "Notes",
    type: "textarea",
    placeholder: "Packing preferences, documents needed (COA, MSDS), timelines…",
  },
];

export const contactFormFields: FieldDefinition[] = [
  {
    name: "name",
    label: "Full name",
    type: "text",
    required: true,
    autoComplete: "name",
    width: "half",
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
    autoComplete: "email",
    width: "half",
  },
  {
    name: "phone",
    label: "Phone / WhatsApp",
    type: "tel",
    autoComplete: "tel",
    width: "half",
    placeholder: "Optional",
  },
  { name: "subject", label: "Subject", type: "text", width: "half", placeholder: "Optional" },
  { name: "message", label: "Message", type: "textarea", required: true },
];

/** Hidden field that only bots fill in. Submissions with a value are silently dropped. */
export const HONEYPOT_FIELD = "website";
