import {
  enquiryKinds,
  enquiryStatuses,
  getEnquiryKind,
  legacyStatusLabels,
} from "@/config/enquiries";
import { quantityConfig } from "@/config/quantities";
import type { EnquiryRecord } from "./types";
import { formatQuantity } from "./units";

/** Display helpers shared by the admin inbox and CSV export. */
export const statusLabel = (status: string) =>
  enquiryStatuses.find((s) => s.id === status)?.label ?? legacyStatusLabels[status] ?? status;
export const kindLabel = (kind: string) => getEnquiryKind(kind)?.label ?? kind;
export const kindOptions = Object.values(enquiryKinds).map((kind) => ({
  id: kind.id,
  label: kind.label,
}));

export function formatReceived(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: quantityConfig.timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/** One-line summary of what was requested, e.g. "Niacinamide (2 kg); Bakuchiol". */
export function summariseRequirement(record: EnquiryRecord): string {
  const parts = [
    ...(record.product
      ? [record.product.name + (record.product.grade ? ` (${record.product.grade})` : "")]
      : []),
    ...record.lines
      .filter((line) => !record.product || line.productSlug !== record.product.slug)
      .map(
        (line) =>
          line.name +
          (line.quantity !== undefined && line.unit
            ? ` (${formatQuantity(line.quantity, line.unit)})`
            : ""),
      ),
  ];
  if (record.fields.ingredients) parts.push(record.fields.ingredients.split("\n")[0] ?? "");
  if (record.pasted) {
    const count = record.pasted.split("\n").filter((line) => line.trim()).length;
    parts.push(`Pasted list (${count} ${count === 1 ? "line" : "lines"})`);
  }
  if (record.product && record.lines[0]?.quantity !== undefined && record.lines[0].unit) {
    parts[0] += `, ${formatQuantity(record.lines[0].quantity, record.lines[0].unit)}`;
  }
  return (
    parts.filter(Boolean).join("; ") ||
    record.fields.subject ||
    record.fields.message?.slice(0, 80) ||
    "-"
  );
}

export function csvCell(value: unknown): string {
  const text = value === undefined || value === null ? "" : String(value);
  // Neutralise spreadsheet formula injection, then quote.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function enquiriesToCsv(records: EnquiryRecord[]): string {
  const header = [
    "Reference",
    "Received",
    "Type",
    "Status",
    "Name",
    "Organisation",
    "Email",
    "Phone",
    "Requirement",
    "Pasted list",
    "Details",
    "Team notification",
    "Customer acknowledgement",
  ];
  const rows = records.map((r) => [
    r.reference,
    formatReceived(r.createdAt),
    kindLabel(r.kind),
    statusLabel(r.status),
    r.contact.name,
    r.contact.organisation,
    r.contact.email,
    r.contact.phone,
    summariseRequirement(r),
    r.pasted,
    Object.entries(r.fields)
      .filter(([, v]) => v)
      .map(([k, v]) => `${k}: ${v}`)
      .join(" | "),
    r.teamNotification,
    r.customerAcknowledgement,
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
