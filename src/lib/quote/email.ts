import type { FieldDefinition, FieldValues } from "@/lib/forms/fields";
import { formatTimestamp, renderEmailLayout, renderTable, type DetailRow } from "@/lib/mail/render";
import { formatQuantity } from "./units";

export interface ResolvedQuoteItem {
  name: string;
  productSlug?: string;
  categoryName?: string;
  option?: string;
  optionLabel?: string;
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
} {
  const product = item.isCustom
    ? `${item.name} (not in catalog)`
    : `${item.name}${item.categoryName ? `\n${item.categoryName}` : ""}`;
  const option = item.option
    ? `${item.optionLabel ? `${item.optionLabel}: ` : ""}${item.option}`
    : "-";
  return { product, option, quantity: formatQuantity(item.quantity, item.unit) };
}

export function renderQuoteEmail(
  request: QuoteRequest,
  context: { companyName: string; fields: readonly FieldDefinition[]; timeZone: string },
) {
  const { customer, items, reference } = request;
  const who = [customer.name, customer.company].filter(Boolean).join(" · ");
  const subject = `Quote request ${reference}: ${who} (${items.length} item${items.length === 1 ? "" : "s"})`;
  const submitted = formatTimestamp(request.submittedAt, context.timeZone);
  const described = items.map(describeItem);

  const html = renderEmailLayout({
    title: `New quote request ${reference}`,
    intro: `Received ${submitted} via the ${context.companyName} website.`,
    sections: [
      { heading: "Customer", rows: customerRows(context.fields, customer) },
      {
        heading: `Requested items (${items.length})`,
        html: renderTable(
          ["#", "Product", "Grade / option", "Quantity"],
          described.map((d, i) => [String(i + 1), d.product, d.option, d.quantity]),
        ),
      },
    ],
    footer: "Reply to this email to respond to the customer directly.",
  });

  const text = [
    `New quote request ${reference}`,
    `Received ${submitted}`,
    "",
    "CUSTOMER",
    ...customerRows(context.fields, customer).map(([label, value]) => `${label}: ${value}`),
    "",
    `ITEMS (${items.length})`,
    ...described.map(
      (d, i) =>
        `${i + 1}. ${d.product.replace("\n", " | ")}${d.option !== "-" ? ` | ${d.option}` : ""} | ${d.quantity}`,
    ),
    "",
    "Reply to this email to respond to the customer directly.",
  ].join("\n");

  return { subject, html, text };
}
