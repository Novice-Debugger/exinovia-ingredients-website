import { z } from "zod";
import { HONEYPOT_FIELD, quoteFormFields } from "@/config/forms";
import { quoteConfig } from "@/config/quote";
import { buildFieldsSchema } from "@/lib/forms/fields";
import { validateQuantity } from "./units";

/** One line in a quote request as sent by the browser. */
export const quoteItemInputSchema = z
  .object({
    /** Catalog product slug. Omitted for custom (unlisted) items. */
    productSlug: z.string().max(120).optional(),
    /** Free-text product name for items that aren't in the catalog. */
    customName: z.string().trim().max(120).optional(),
    option: z.string().trim().max(80).optional(),
    quantity: z.number({ error: "Enter a quantity" }),
    unit: z.string(),
  })
  .superRefine((item, ctx) => {
    if (!item.productSlug && !item.customName) {
      ctx.addIssue({ code: "custom", path: ["customName"], message: "Enter a product name" });
    }
    const quantityError = validateQuantity(item.quantity, item.unit);
    if (quantityError) ctx.addIssue({ code: "custom", path: ["quantity"], message: quantityError });
  });

export const quoteCustomerSchema = buildFieldsSchema(quoteFormFields);

export const quoteRequestInputSchema = z.object({
  customer: quoteCustomerSchema,
  items: z
    .array(quoteItemInputSchema)
    .min(1, "Add at least one product to your quote list")
    .max(quoteConfig.maxItems, `A quote can include up to ${quoteConfig.maxItems} items`),
  [HONEYPOT_FIELD]: z.string().optional(),
});

export type QuoteItemInput = z.input<typeof quoteItemInputSchema>;
export type QuoteRequestInput = z.input<typeof quoteRequestInputSchema>;
