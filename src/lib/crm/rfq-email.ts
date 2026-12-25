import type { RfqCompany, Sender } from "@/lib/admin/rfq-email";
import { escapeHtml } from "@/lib/mail/render";

/**
 * The request for quotation one supplier receives for an enquiry: only the products it lists, the
 * enquiry code in the subject (so replies can be linked back), and never the buyer's name or
 * contact details. Pure, so the enquiry page can preview it.
 */

export interface EnquiryRfqContent {
  reference: string;
  deliverTo: string;
  neededBy: string;
  supplierName: string;
  contactName: string;
  products: {
    name: string;
    cas: string;
    grade: string;
    quantity?: number;
    unit: string;
    packing: string;
  }[];
}

const TO_CONFIRM = "to be confirmed";

export const quantityText = (quantity: number | undefined, unit: string) =>
  quantity === undefined
    ? ""
    : `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 }).format(quantity)} ${unit}`;

/** "Acetone 10 kg" or "Niacinamide 25 kg, Hyaluronic acid 1 kg" (first three, then "+ 2 more"). */
export function productsLine(products: EnquiryRfqContent["products"]) {
  const parts = products.map((p) =>
    [p.name, quantityText(p.quantity, p.unit)].filter(Boolean).join(" "),
  );
  return parts.length > 3
    ? `${parts.slice(0, 3).join(", ")} + ${parts.length - 3} more`
    : parts.join(", ");
}

export const enquiryRfqSubject = (content: Pick<EnquiryRfqContent, "reference" | "products">) =>
  `RFQ ${content.reference} · ${productsLine(content.products)}`;

/** The city or area only: the buyer's full address is never sent to suppliers. */
const deliveryArea = (deliverTo: string) => deliverTo.split("\n")[0]!.trim();

export function renderEnquiryRfq(content: EnquiryRfqContent, sender: Sender, company: RfqCompany) {
  const greeting = `Dear ${content.contactName || `${content.supplierName} team`},`;
  const intro =
    content.products.length === 1
      ? "We would like your quotation for the ingredient below."
      : `We would like your quotation for the ${content.products.length} ingredients below. Please quote for any you can supply.`;
  const terms: [string, string][] = [
    ["Delivery to", deliveryArea(content.deliverTo) || TO_CONFIRM],
    ["Needed by", content.neededBy || TO_CONFIRM],
  ];
  const asks = [
    "Price per unit, with the currency, and whether taxes and freight are included",
    "Minimum order quantity and packing",
    "Lead time",
    "Available documents (COA, specification sheet, MSDS)",
    "Validity of the offer",
  ];
  const closing = `Please reply to this email and keep the reference ${content.reference} in the subject line.`;
  const signature = [
    sender.name,
    company.name,
    `${company.email} · ${company.phone}`,
    company.website,
  ];
  const productText = content.products.map((p, i) =>
    [
      `${i + 1}. ${p.name}`,
      p.cas ? `CAS ${p.cas}` : "",
      p.grade ? `Grade: ${p.grade}` : "",
      `Quantity: ${quantityText(p.quantity, p.unit) || TO_CONFIRM}`,
      p.packing ? `Packing: ${p.packing}` : "",
    ]
      .filter(Boolean)
      .join(" · "),
  );

  const text = [
    greeting,
    "",
    intro,
    "",
    ...productText,
    "",
    ...terms.map(([label, value]) => `${label}: ${value}`),
    "",
    "Please include in your quotation:",
    ...asks.map((a) => `- ${a}`),
    "",
    closing,
    "",
    "Kind regards,",
    ...signature,
  ].join("\n");

  const cell = "padding:6px 12px 6px 0;border-bottom:1px solid #e3e8ef;vertical-align:top";
  const p = (inner: string) => `<p style="margin:0 0 14px">${inner}</p>`;
  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1f2a3c">
<div style="max-width:640px">
${p(escapeHtml(greeting))}
${p(escapeHtml(intro))}
<table role="presentation" style="border-collapse:collapse;margin:0 0 14px;width:100%">
<tr style="text-align:left;color:#5b6779;font-size:12px"><th style="${cell}">Ingredient</th><th style="${cell}">Grade</th><th style="${cell}">Quantity</th><th style="${cell}">Packing</th></tr>
${content.products
  .map(
    (item) =>
      `<tr><td style="${cell}"><b>${escapeHtml(item.name)}</b>${item.cas ? `<br><span style="color:#5b6779">CAS ${escapeHtml(item.cas)}</span>` : ""}</td><td style="${cell}">${escapeHtml(item.grade || "-")}</td><td style="${cell}">${escapeHtml(quantityText(item.quantity, item.unit) || TO_CONFIRM)}</td><td style="${cell}">${escapeHtml(item.packing || "-")}</td></tr>`,
  )
  .join("\n")}
</table>
<table role="presentation" style="border-collapse:collapse;margin:0 0 14px">${terms
    .map(
      ([label, value]) =>
        `<tr><td style="padding:3px 16px 3px 0;color:#5b6779">${escapeHtml(label)}</td><td style="padding:3px 0;font-weight:bold">${escapeHtml(value)}</td></tr>`,
    )
    .join("")}</table>
${p("Please include in your quotation:")}
<ul style="margin:0 0 14px;padding-left:20px">${asks.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul>
${p(escapeHtml(closing))}
<p style="margin:0">Kind regards,<br>${signature.map(escapeHtml).join("<br>")}</p>
</div></body></html>`;

  return { subject: enquiryRfqSubject(content), text, html };
}
