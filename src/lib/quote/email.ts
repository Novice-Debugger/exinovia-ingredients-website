import type { FieldDefinition, FieldValues } from "@/lib/forms/fields";
import { formatTimestamp, renderEmailLayout, renderTable, type DetailRow } from "@/lib/mail/render";
import { formatQuantity } from "./units";

export interface ResolvedQuoteItem {
  name: string;
  productSlug?: string;
  categoryName?: string;
  option?: string;
  optionLabel?: string;
  packaging?: string;
  quantity: number;
  unit: string;
  isCustom: boolean;
  productUrl?: string;
}

export interface QuoteRequest {
  reference: string;
  submittedAt: Date;
  customer: FieldValues;
  items: ResolvedQuoteItem[];
}

export function customerRows(fields: readonly FieldDefinition[], values: FieldValues): DetailRow[] {
  return fields.flatMap((field) => {
    const value = values[field.name];
    return value ? [[field.label, value] as DetailRow] : [];
  });
}

function describeItem(item: ResolvedQuoteItem): {
  product: string;
  option: string;
  quantity: string;
  packaging: string;
} {
  const product = item.isCustom
    ? `${item.name} (not in catalogue)`
    : `${item.name}${item.categoryName ? `\n${item.categoryName}` : ""}`;
  const option = item.option
    ? `${item.optionLabel ? `${item.optionLabel}: ` : ""}${item.option}`
    : "-";
  return {
    product,
    option,
    quantity: formatQuantity(item.quantity, item.unit),
    packaging: item.packaging ?? "-",
  };
}

export function renderQuoteEmail(
  request: QuoteRequest,
  context: { companyName: string; fields: readonly FieldDefinition[]; timeZone: string },
) {
  const { customer, items, reference } = request;
  const who = [customer.name, customer.organisation].filter(Boolean).join(" · ");
  const subject = `Quotation request ${reference}: ${who} (${items.length} ingredient${items.length === 1 ? "" : "s"})`;
  const submitted = formatTimestamp(request.submittedAt, context.timeZone);
  const described = items.map(describeItem);

  const html = renderEmailLayout({
    title: `New quotation request ${reference}`,
    intro: `Received ${submitted} via the ${context.companyName} website.`,
    sections: [
      { heading: "Customer", rows: customerRows(context.fields, customer) },
      {
        heading: `Requested ingredients (${items.length})`,
        html: renderTable(
          ["#", "Ingredient", "Grade / option", "Quantity", "Packaging"],
          described.map((d, i) => [String(i + 1), d.product, d.option, d.quantity, d.packaging]),
        ),
      },
    ],
    footer: "Reply to this email to respond to the customer directly.",
  });

  const text = [
    `New quotation request ${reference}`,
    `Received ${submitted}`,
    "",
    "CUSTOMER",
    ...customerRows(context.fields, customer).map(([label, value]) => `${label}: ${value}`),
    "",
    `INGREDIENTS (${items.length})`,
    ...described.map(
      (d, i) =>
        `${i + 1}. ${d.product.replace("\n", " | ")}${d.option !== "-" ? ` | ${d.option}` : ""} | ${d.quantity}${d.packaging !== "-" ? ` | Packaging: ${d.packaging}` : ""}`,
    ),
    "",
    "Reply to this email to respond to the customer directly.",
  ].join("\n");

  return { subject, html, text };
}
