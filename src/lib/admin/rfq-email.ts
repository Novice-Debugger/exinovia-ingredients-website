import { escapeHtml } from "@/lib/mail/render";
import type { ResolvedIngredient } from "./ingredient-match";

/** The request-for-quotation email. Pure, so the send page can preview it in the browser. */

export interface RfqEmailFields {
  ref: string;
  subject: string;
  ingredient: ResolvedIngredient;
  grade: string;
  quantity: string;
  deliveryTo: string;
  neededBy: string;
  message: string;
}

export interface Sender {
  name: string;
  email: string;
}

export const rfqSubject = (ingredientName: string, ref: string) =>
  `Request for quotation: ${ingredientName} [${ref}]`;

export interface RfqCompany {
  name: string;
  email: string;
  phone: string;
  website: string;
}

/** The email one supplier receives. */
export function renderRfqEmail(
  rfq: RfqEmailFields,
  recipient: { supplierName: string; contactName: string },
  sender: Sender,
  company: RfqCompany,
) {
  const greeting = `Dear ${recipient.contactName || `${recipient.supplierName} team`},`;
  const details: [string, string][] = [
    ["Ingredient", rfq.ingredient.name],
    ["Grade / specification", rfq.grade],
    ["Quantity", rfq.quantity],
    ["Delivery to", rfq.deliveryTo],
    ["Needed by", rfq.neededBy],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  const asks = [
    "Price, with the currency and unit, and whether taxes and freight are included",
    "Minimum order quantity",
    "Lead time",
    "Available documents (COA, specification sheet, MSDS)",
    "Validity of the offer",
  ];
  const intro = `We would like your quotation for the ingredient below.`;
  const closing = `Please reply to this email and keep the reference ${rfq.ref} in the subject line.`;
  const signature = [
    sender.name,
    company.name,
    `${company.email} · ${company.phone}`,
    company.website,
  ];

  const text = [
    greeting,
    "",
    intro,
    "",
    ...details.map(([label, value]) => `${label}: ${value}`),
    ...(rfq.message ? ["", rfq.message] : []),
    "",
    "Please include in your quotation:",
    ...asks.map((a) => `- ${a}`),
    "",
    closing,
    "",
    "Kind regards,",
    ...signature,
  ].join("\n");

  const p = (content: string) => `<p style="margin:0 0 14px">${content}</p>`;
  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#0f1b33">
<div style="max-width:640px">
${p(escapeHtml(greeting))}
${p(escapeHtml(intro))}
<table role="presentation" style="border-collapse:collapse;margin:0 0 14px">${details
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 16px 4px 0;color:#51607a;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td><td style="padding:4px 0;font-weight:bold">${escapeHtml(value)}</td></tr>`,
    )
    .join("")}</table>
${rfq.message ? p(escapeHtml(rfq.message).replace(/\n/g, "<br>")) : ""}
${p("Please include in your quotation:")}
<ul style="margin:0 0 14px;padding-left:20px">${asks.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul>
${p(escapeHtml(closing))}
<p style="margin:0">Kind regards,<br>${signature.map(escapeHtml).join("<br>")}</p>
</div></body></html>`;

  return { subject: rfq.subject, text, html };
}
