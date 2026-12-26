/** Pictures sent inside an email (logos, signatures), put into its HTML as data links. */

/** Kept up to this size each, and in total. */
const MAX_INLINE_IMAGE = 200_000;
const MAX_INLINE_TOTAL = 600_000;

export interface InlinePart {
  contentId: string;
  type: string;
  content: Uint8Array;
}

/** Puts pictures sent inside the email ("cid:" links) into the HTML itself, within size limits. */
export function inlineImages(html: string, parts: InlinePart[]): string {
  let total = 0;
  const byId = new Map<string, string>();
  for (const part of parts) {
    const id = part.contentId.replace(/^<|>$/g, "").trim().toLowerCase();
    if (!id || !part.type.startsWith("image/") || part.content.byteLength > MAX_INLINE_IMAGE)
      continue;
    if (total + part.content.byteLength > MAX_INLINE_TOTAL) continue;
    total += part.content.byteLength;
    byId.set(id, `data:${part.type};base64,${Buffer.from(part.content).toString("base64")}`);
  }
  if (!byId.size) return html;
  return html.replace(/cid:([^"'\s)>]+)/gi, (match, id: string) => {
    const key = decodeURIComponent(id).toLowerCase();
    return byId.get(key) ?? match;
  });
}
