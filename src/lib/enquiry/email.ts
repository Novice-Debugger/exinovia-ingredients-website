import { contactFields, type EnquiryKindDefinition } from "@/config/enquiries";
import { CHECKBOX_SEPARATOR, type FieldDefinition, type FieldValues } from "@/lib/forms/fields";
import {
  escapeHtml,
  formatTimestamp,
  renderEmailLayout,
  renderTable,
  type DetailRow,
} from "@/lib/mail/render";
import type { EnquiryRecord, ResolvedLine } from "./types";
import { formatQuantity } from "./units";

export function fieldRows(fields: readonly FieldDefinition[], values: FieldValues): DetailRow[] {
  return fields.flatMap((field) => {
    const value = values[field.name];
    if (!value) return [];
    return [
      [
        field.label,
        field.type === "checkboxes" ? value.split(CHECKBOX_SEPARATOR).join(", ") : value,
      ] as DetailRow,
    ];
  });
}

function describeLine(line: ResolvedLine) {
  return {
    ingredient: line.listed
      ? `${line.name}${line.categoryName ? `\n${line.categoryName}` : ""}`
      : `${line.name} (not in catalogue)`,
    grade:
      [line.grade ? `${line.gradeLabel ?? "Grade"}: ${line.grade}` : "", line.specification ?? ""]
        .filter(Boolean)
        .join("\n") || "-",
    quantity:
      line.quantity !== undefined && line.unit
        ? formatQuantity(line.quantity, line.unit)
        : "To be confirmed",
    packaging: line.packaging ?? "-",
  };
}

interface EmailContext {
  companyName: string;
  siteUrl: string;
  /** Base URL of the CRM (its own domain when the website and CRM are split). */
  crmUrl?: string;
  timeZone: string;
}

/** Notification to the Exinovia team. All customer values are escaped by the layout helpers. */
export function renderTeamEmail(
  kind: EnquiryKindDefinition,
  record: EnquiryRecord,
  context: EmailContext,
) {
  const who = [record.contact.name, record.contact.organisation].filter(Boolean).join(" · ");
  const lineCount = record.lines.length;
  const subject = `${kind.label}: ${record.reference} · ${who}${lineCount > 1 ? ` (${lineCount} ingredients)` : ""}`;
  const received = formatTimestamp(record.createdAt, context.timeZone);
  const described = record.lines.map(describeLine);
  const inboxUrl = `${context.crmUrl ?? context.siteUrl}/admin/enquiries/${record.reference}`;

  const sections = [
    { heading: "Contact", rows: fieldRows(contactFields, record.contact) },
    ...(record.product
      ? [
          {
            heading: "Ingredient",
            rows: [
              ["Ingredient", record.product.name],
              ...(record.product.categoryName
                ? [["Category", record.product.categoryName] as DetailRow]
                : []),
              ...(record.product.grade
                ? [[record.product.gradeLabel ?? "Grade", record.product.grade] as DetailRow]
                : []),
              ["Page", record.product.url],
            ] as DetailRow[],
          },
        ]
      : []),
    ...(described.length
      ? [
          {
            heading: `Requirements (${described.length})`,
            html: renderTable(
              ["#", "Ingredient", "Grade / specification", "Quantity", "Packaging"],
              described.map((d, i) => [
                String(i + 1),
                d.ingredient,
                d.grade,
                d.quantity,
                d.packaging,
              ]),
            ),
          },
        ]
      : []),
    ...(record.pasted
      ? [
          {
            heading: "Pasted requirement list",
            html: `<pre style="white-space:pre-wrap;font-size:13px;background:#f5f8fc;padding:12px;border-radius:8px">${escapeHtml(record.pasted)}</pre>`,
          },
        ]
      : []),
    { heading: "Details", rows: fieldRows(kind.fields, record.fields) },
  ];

  const html = renderEmailLayout({
    title: `${kind.emailTitle} ${record.reference}`,
    intro: `Received ${received} via the ${context.companyName} website (${kind.family}).`,
    sections,
    footer: `Reply to this email to respond to the customer directly. Manage it in the enquiry inbox: ${inboxUrl}`,
  });

  const text = [
    `${kind.emailTitle} ${record.reference}`,
    `Received ${received} (${kind.family})`,
    "",
    "CONTACT",
    ...fieldRows(contactFields, record.contact).map(([l, v]) => `${l}: ${v}`),
    ...(record.product
      ? [
          "",
          `INGREDIENT: ${record.product.name}${record.product.grade ? ` | ${record.product.gradeLabel ?? "Grade"}: ${record.product.grade}` : ""}`,
          record.product.url,
        ]
      : []),
    ...(described.length
      ? [
          "",
          `REQUIREMENTS (${described.length})`,
          ...described.map(
            (d, i) =>
              `${i + 1}. ${d.ingredient.replace("\n", " | ")} | ${d.grade.replace("\n", " | ")} | ${d.quantity} | Packaging: ${d.packaging}`,
          ),
        ]
      : []),
    ...(record.pasted ? ["", "PASTED LIST", record.pasted] : []),
    "",
    "DETAILS",
    ...fieldRows(kind.fields, record.fields).map(([l, v]) => `${l}: ${v}`),
    "",
    `Enquiry inbox: ${inboxUrl}`,
  ].join("\n");

  return { subject, html, text };
}

/**
 * Acknowledgement to the customer. Confirms receipt only, never availability, pricing or supply
 * (Website Blueprint WS05).
 */
export function renderAcknowledgement(
  kind: EnquiryKindDefinition,
  record: EnquiryRecord,
  context: EmailContext & { contactEmail: string; contactPhone: string },
) {
  const name = record.contact.name ?? "";
  const items = [
    ...(record.product
      ? [record.product.name + (record.product.grade ? ` (${record.product.grade})` : "")]
      : []),
    ...record.lines.map(
      (line) =>
        line.name +
        (line.quantity !== undefined && line.unit
          ? `, ${formatQuantity(line.quantity, line.unit)}`
          : ""),
    ),
  ];
  const subject = `Your requirements have been received (${record.reference})`;
  const paragraphs = [
    `Dear ${name},`,
    `Thank you for connecting with ${context.companyName}. Your requirements have been received under reference ${record.reference}.`,
    kind.successBody,
    `If you need to add any details, please reply to this email or contact us at ${context.contactEmail} or ${context.contactPhone}, quoting your reference.`,
  ];
  const html = renderEmailLayout({
    title: "Your requirements have been received",
    intro: `Reference ${record.reference}`,
    sections: [
      {
        heading: "Message",
        html: paragraphs
          .map(
            (p) => `<p style="font-size:14px;color:#0f1b33;line-height:1.6">${escapeHtml(p)}</p>`,
          )
          .join(""),
      },
      ...(items.length
        ? [
            {
              heading: "Your requirement",
              html: `<ul style="font-size:14px;color:#0f1b33">${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`,
            },
          ]
        : []),
    ],
    footer: `${context.companyName} · ${context.siteUrl}`,
  });
  const text = [
    ...paragraphs,
    ...(items.length ? ["", "Your requirement:", ...items.map((i) => `- ${i}`)] : []),
    "",
    context.companyName,
  ].join("\n\n");
  return { subject, html, text };
}
