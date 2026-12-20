import { z } from "zod";
import {
  contactFields,
  contactRule,
  HONEYPOT_FIELD,
  type EnquiryKindDefinition,
} from "@/config/enquiries";
import { quantityConfig } from "@/config/quantities";
import { buildFieldsSchema, type FieldDefinition } from "@/lib/forms/fields";
import { validateQuantity } from "./units";

/** One ingredient requirement line as sent by the browser. Only the ingredient is mandatory. */
export const lineInputSchema = z
  .object({
    productSlug: z.string().trim().max(120).optional(),
    name: z.string().trim().max(160).optional(),
    grade: z.string().trim().max(120).optional(),
    specification: z.string().trim().max(200).optional(),
    quantity: z.number().optional(),
    unit: z.string().max(10).optional(),
    packaging: z.string().trim().max(160).optional(),
  })
  .superRefine((line, ctx) => {
    if (!line.productSlug && !line.name) {
      ctx.addIssue({ code: "custom", path: ["name"], message: "Enter the ingredient name" });
    }
    if (line.quantity !== undefined) {
      const problem = line.unit ? validateQuantity(line.quantity, line.unit) : "Choose a unit";
      if (problem)
        ctx.addIssue({ code: "custom", path: [line.unit ? "quantity" : "unit"], message: problem });
    }
  });

export type LineInput = z.input<typeof lineInputSchema>;

export const productContextSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  grade: z.string().trim().max(120).optional(),
});

/** The contact fields for a kind, with those it requires marked as required. */
export function contactFieldsFor(kind: EnquiryKindDefinition): FieldDefinition[] {
  const required = new Set<string>(kind.contactRequired ?? []);
  return contactFields.map((field) =>
    required.has(field.name) ? { ...field, required: true } : field,
  );
}

/** Kind-specific fields, minus those replaced by a product context. */
export function fieldsFor(kind: EnquiryKindDefinition, hasProduct: boolean) {
  return kind.fields.filter((field) => !(hasProduct && field.omitWithProduct));
}

/**
 * Request body schema for an enquiry kind. Shared by the browser (instant feedback) and the API
 * (authoritative validation), so both always agree.
 */
export function buildEnquirySchema(kind: EnquiryKindDefinition, options: { hasProduct: boolean }) {
  // Each rule sits on the part it checks, so customers see every problem in one pass (object-level
  // refinements only run once all fields are individually valid).
  const contact = buildFieldsSchema(contactFieldsFor(kind)).superRefine((values, ctx) => {
    if (!contactRule.oneOf.some((key) => values[key])) {
      ctx.addIssue({ code: "custom", path: [contactRule.oneOf[0]], message: contactRule.message });
    }
  });
  const product =
    kind.productContext === "none"
      ? z.undefined().optional()
      : kind.productContext === "required"
        ? productContextSchema
        : productContextSchema.optional();
  const lines = z
    .array(lineInputSchema)
    .max(
      kind.lines === "none" ? 0 : quantityConfig.maxLines,
      `Up to ${quantityConfig.maxLines} ingredients per enquiry`,
    );

  return z
    .object({
      submissionId: z.string().regex(/^[0-9a-f-]{16,64}$/i, "Invalid submission"),
      contact,
      fields: buildFieldsSchema(fieldsFor(kind, options.hasProduct)),
      product,
      lines: (kind.lines === "product"
        ? lines.length(1, "Specify your requirement for this ingredient")
        : lines
      ).default([]),
      pasted:
        kind.lines === "multiple"
          ? z.string().trim().max(10_000).optional()
          : z.undefined().optional(),
      sourcePath: z.string().max(300).optional(),
      [HONEYPOT_FIELD]: z.string().optional(),
    })
    .superRefine((data, ctx) => {
      if (kind.lines === "multiple" && data.lines.length === 0 && !data.pasted) {
        ctx.addIssue({
          code: "custom",
          path: ["lines"],
          message: "Add at least one ingredient to your enquiry",
        });
      }
    });
}

export type EnquiryInput = z.input<ReturnType<typeof buildEnquirySchema>>;
