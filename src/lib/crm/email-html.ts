import sanitizeHtml from "sanitize-html";
import { sql, type Db } from "@/lib/admin/db";
import { accessToken, gmailRaw, googleConfig } from "./google";
import type { CrmEmail } from "./emails";
import { parseEml } from "./mail/parse";

export { inlineImages, type InlinePart } from "./mail/inline-images";

/**
 * The email as its sender formatted it (tables, bold, colours, logos), kept beside the plain text
 * the CRM reads. It is cleaned here and shown in a sandboxed frame that cannot run scripts, so a
 * hostile email can do no more than look odd.
 */

/** Stored HTML is capped; a larger email is shown as plain text. */
const MAX_HTML = 900_000;

/** The HTML worth keeping, or "" when there is none or it is too large. */
export function keepableHtml(html: string | undefined): string {
  const value = (html ?? "").trim();
  if (!value || value.length > MAX_HTML) return "";
  return value;
}

const allowedTags = [
  ...sanitizeHtml.defaults.allowedTags,
  "img",
  "font",
  "center",
  "span",
  "style",
  "u",
  "s",
  "strike",
  "small",
  "big",
  "colgroup",
  "col",
];

/**
 * Cleans an email's HTML: no scripts, frames, forms or event handlers; links open in a new tab;
 * pictures only from the web or from inside the email.
 */
export function sanitizeEmailHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags,
    // The frame shows the email on its own, without the site's styles, so the sender's own
    // <style> rules are kept. Nothing can be fetched by them (see the frame's policy).
    allowVulnerableTags: true,
    allowedAttributes: {
      "*": [
        "style",
        "class",
        "align",
        "valign",
        "width",
        "height",
        "bgcolor",
        "color",
        "dir",
        "title",
        "lang",
      ],
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "width", "height", "border"],
      table: ["border", "cellpadding", "cellspacing", "width", "bgcolor", "align"],
      td: ["colspan", "rowspan", "nowrap", "width", "bgcolor", "align", "valign"],
      th: ["colspan", "rowspan", "nowrap", "width", "bgcolor", "align", "valign"],
      col: ["span", "width"],
      colgroup: ["span", "width"],
      font: ["face", "size", "color"],
      ol: ["start", "type"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https", "data"] },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, target: "_blank", rel: "noopener noreferrer" },
      }),
    },
    exclusiveFilter: (frame) =>
      frame.tag === "img" &&
      typeof frame.attribs.src === "string" &&
      frame.attribs.src.startsWith("data:") &&
      !/^data:image\/(png|jpe?g|gif|webp|bmp);/i.test(frame.attribs.src),
  });
}

export async function saveEmailHtml(db: Db, emailId: string, html: string) {
  await db.query(sql`
    INSERT INTO email_bodies (email_id, html) VALUES (${emailId}, ${html})
    ON CONFLICT (email_id) DO UPDATE SET html = excluded.html`);
}

/**
 * The cleaned HTML of an email, or undefined when it only has plain text. Emails brought in from
 * Gmail before this was kept are fetched from Gmail once, the first time they are opened.
 */
export async function emailHtml(
  db: Db,
  email: Pick<CrmEmail, "id" | "origin" | "externalId" | "accountId">,
  options: { fetchImpl?: typeof fetch } = {},
): Promise<string | undefined> {
  const [row] = await db.query(sql`SELECT html FROM email_bodies WHERE email_id = ${email.id}`);
  let html = row ? String(row.html ?? "") : undefined;
  if (html === undefined && email.origin === "gmail" && email.externalId && email.accountId) {
    const config = googleConfig();
    if (config) {
      try {
        const token = await accessToken(db, config, email.accountId, options.fetchImpl);
        const raw = await gmailRaw(token, email.externalId, options.fetchImpl);
        html = keepableHtml((await parseEml(raw.bytes)).html);
        await saveEmailHtml(db, email.id, html);
      } catch (error) {
        // Gmail out of reach: show the plain text now and try again next time.
        console.warn("[crm] could not fetch the email's formatting", error);
        return undefined;
      }
    }
  }
  return html ? sanitizeEmailHtml(html) : undefined;
}
