import { z } from "zod";
import { HONEYPOT_FIELD, quoteFormFields } from "@/config/forms";
import { quoteConfig } from "@/config/quote";
import { buildFieldsSchema } from "@/lib/forms/fields";
import { validateQuantity } from "./units";

/** One ingredient line in a quotation request as sent by the browser. */
export const quoteItemInputSchema = z
  .object({
    /** Catalog product slug. Omitted for custom (unlisted) items. */
    productSlug: z.string().max(120).optional(),
    /** Free-text product name for items that aren't in the catalog. */
    customName: z.string().trim().max(120).optional(),
    option: z.string().trim().max(80).optional(),
    packaging: z.string().trim().max(120).optional(),
    quantity: z.number({ error: "Enter a quantity" }),
    unit: z.string(),
  })
  .superRefine((item, ctx) => {
    if (!item.productSlug && !item.customName) {
      ctx.addIssue({ code: "custom", path: ["customName"], message: "Enter the ingredient name" });
    }
    const quantityError = validateQuantity(item.quantity, item.unit);
    if (quantityError) ctx.addIssue({ code: "custom", path: ["quantity"], message: quantityError });
  });

export const quoteCustomerSchema = buildFieldsSchema(quoteFormFields);

export const quoteRequestInputSchema = z.object({
  customer: quoteCustomerSchema,
  items: z
    .array(quoteItemInputSchema)
    .min(1, "Add at least one ingredient to your requirements")
    .max(
      quoteConfig.maxItems,
      `A quotation request can include up to ${quoteConfig.maxItems} ingredients`,
    ),
  [HONEYPOT_FIELD]: z.string().optional(),
});

export type QuoteItemInput = z.input<typeof quoteItemInputSchema>;
export type QuoteRequestInput = z.input<typeof quoteRequestInputSchema>;
