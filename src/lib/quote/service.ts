import { HONEYPOT_FIELD, quoteFormFields } from "@/config/forms";
import { quoteConfig } from "@/config/quote";
import type { Catalog } from "@/lib/catalog";
import { issuesToFieldErrors, type FieldErrors } from "@/lib/forms/fields";
import type { SubmissionResult } from "@/lib/forms/submission";
import type { Mailer } from "@/lib/mail";
import { renderQuoteEmail, type ResolvedQuoteItem } from "./email";
import { createReference } from "./reference";
import { quoteRequestInputSchema } from "./schema";

export interface QuoteServiceDeps {
  catalog: Pick<Catalog, "getProduct" | "getCategory">;
  mailer: Mailer;
  mail: { from: string; recipients: string[] };
  companyName: string;
  siteUrl: string;
  now?: () => Date;
  random?: () => number;
}

/**
 * Validates a quote request against the form config and the live catalog, then notifies the team.
 * Throws only for delivery/infrastructure failures; bad input returns `{ ok: false }`.
 */
export async function submitQuoteRequest(
  input: unknown,
  deps: QuoteServiceDeps,
): Promise<SubmissionResult> {
  const parsed = quoteRequestInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: "invalid", fieldErrors: issuesToFieldErrors(parsed.error.issues) };
  }

  const now = deps.now?.() ?? new Date();
  const reference = createReference(
    quoteConfig.referencePrefix,
    now,
    quoteConfig.timeZone,
    deps.random,
  );

  // Bots fill the hidden field. Pretend it worked so they don't retry with a different payload.
  if (parsed.data[HONEYPOT_FIELD]) return { ok: true, reference };

  const fieldErrors: FieldErrors = {};
  const items: ResolvedQuoteItem[] = [];

  parsed.data.items.forEach((item, index) => {
    if (!item.productSlug) {
      items.push({
        name: item.customName ?? "Unnamed item",
        option: item.option || undefined,
        packaging: item.packaging || undefined,
        quantity: item.quantity,
        unit: item.unit,
        isCustom: true,
      });
      return;
    }

    const product = deps.catalog.getProduct(item.productSlug);
    if (!product) {
      fieldErrors[`items.${index}`] = "This ingredient is no longer listed. Please remove it.";
      return;
    }
    const option = item.option || undefined;
    if (option && !product.options?.values.includes(option)) {
      fieldErrors[`items.${index}.option`] =
        `Choose a valid ${product.options?.label.toLowerCase() ?? "option"}`;
      return;
    }
    items.push({
      name: product.name,
      productSlug: product.slug,
      categoryName: deps.catalog.getCategory(product.category)?.name,
      option,
      optionLabel: product.options?.label,
      packaging: item.packaging || undefined,
      quantity: item.quantity,
      unit: item.unit,
      isCustom: false,
      productUrl: `${deps.siteUrl}/products/${product.slug}`,
    });
  });

  if (Object.keys(fieldErrors).length > 0) return { ok: false, reason: "invalid", fieldErrors };

  const customer = parsed.data.customer;
  const email = renderQuoteEmail(
    { reference, submittedAt: now, customer, items },
    { companyName: deps.companyName, fields: quoteFormFields, timeZone: quoteConfig.timeZone },
  );

  await deps.mailer.send({
    ...email,
    to: deps.mail.recipients,
    from: deps.mail.from,
    replyTo: customer.email,
  });

  return { ok: true, reference };
}
