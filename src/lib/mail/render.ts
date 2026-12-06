/**
 * Minimal, dependency-free HTML email layout. All dynamic values must pass through `escapeHtml`
 * (the helpers below do this for you).
 */

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const multiline = (value: string) => escapeHtml(value).replace(/\r?\n/g, "<br>");

export type DetailRow = [label: string, value: string];

export interface EmailSection {
  heading: string;
  /** Label/value rows rendered as a two-column table. */
  rows?: DetailRow[];
  /** Pre-rendered, already-escaped HTML. */
  html?: string;
}

export function renderEmailLayout(options: {
  title: string;
  intro: string;
  sections: EmailSection[];
  footer: string;
}): string {
  const sections = options.sections
    .map((section) => {
      const rows = (section.rows ?? [])
        .map(
          ([label, value]) => `<tr>
  <td style="padding:6px 12px 6px 0;color:#51607a;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>
  <td style="padding:6px 0;color:#0f1b33">${multiline(value)}</td>
</tr>`,
        )
        .join("");
      return `<h2 style="font-size:15px;margin:28px 0 8px;color:#224587">${escapeHtml(section.heading)}</h2>
${rows ? `<table role="presentation" style="border-collapse:collapse;font-size:14px">${rows}</table>` : ""}
${section.html ?? ""}`;
    })
    .join("\n");

  return `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f5f8fc;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #dde4ef;border-radius:12px;padding:28px">
<h1 style="font-size:20px;margin:0 0 6px;color:#0f1b33">${escapeHtml(options.title)}</h1>
<p style="margin:0;color:#51607a;font-size:14px">${escapeHtml(options.intro)}</p>
${sections}
<p style="margin:28px 0 0;color:#7b879c;font-size:12px">${escapeHtml(options.footer)}</p>
</div></body></html>`;
}

export function renderTable(headers: string[], rows: string[][]): string {
  const th = headers
    .map(
      (h) =>
        `<th style="text-align:left;padding:8px;border-bottom:2px solid #dde4ef;color:#51607a;font-weight:600">${escapeHtml(h)}</th>`,
    )
    .join("");
  const body = rows
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td style="padding:8px;border-bottom:1px solid #eaf0f8;vertical-align:top">${multiline(cell)}</td>`).join("")}</tr>`,
    )
    .join("");
  return `<table role="presentation" style="border-collapse:collapse;width:100%;font-size:14px;color:#0f1b33"><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table>`;
}

export function formatTimestamp(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
