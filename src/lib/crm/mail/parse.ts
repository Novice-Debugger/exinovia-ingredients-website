import MsgReader, { type FieldsData } from "@kenjiuno/msgreader";
import PostalMime, { type Address } from "postal-mime";
import { inlineImages, type InlinePart } from "./inline-images";

/**
 * Reading emails the team uploads or pastes: .eml (Gmail, Apple Mail, Thunderbird, Outlook "Save
 * as"), .msg (Outlook) and plain text. Also splits a body into the messages of its thread, so a
 * forwarded chain or a reply chain can be shown one message at a time. No Next.js imports.
 */

export interface ParsedAttachment {
  name: string;
  type: string;
  size: number;
  content?: Uint8Array;
}

export interface ParsedMessage {
  fromName: string;
  fromEmail: string;
  to: string[];
  cc: string[];
  subject: string;
  date?: Date;
  messageId: string;
  inReplyTo: string;
  references: string[];
  /** Plain-text body (HTML converted to text when there is no text part). */
  text: string;
  /** The HTML body as sent, with pictures from inside the email put in (not yet cleaned). */
  html?: string;
  attachments: ParsedAttachment[];
  /** Header names lower-cased; the first value of each. */
  headers: Record<string, string>;
}

export class EmailFileError extends Error {}

const MAX_TEXT = 200_000;
const MAX_PART = 20_000;

/* ---------- HTML to text ---------- */

const namedEntities: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  rsquo: "\u2019",
  lsquo: "\u2018",
  rdquo: "\u201d",
  ldquo: "\u201c",
  ndash: "\u2013",
  mdash: "\u2014",
  hellip: "\u2026",
  bull: "\u2022",
  middot: "\u00b7",
  copy: "\u00a9",
  reg: "\u00ae",
  trade: "\u2122",
  deg: "\u00b0",
  rupee: "\u20b9",
  euro: "\u20ac",
  pound: "\u00a3",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const n =
        code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : whole;
    }
    return namedEntities[code.toLowerCase()] ?? whole;
  });
}

const QUOTE_OPEN = "\u0001QO\u0001";
const QUOTE_CLOSE = "\u0001QC\u0001";

/** HTML email body → readable text. Blockquotes become "> " lines so threads can still be split. */
export function htmlToText(html: string): string {
  let s = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(head|style|script|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<blockquote\b[^>]*>/gi, `\n${QUOTE_OPEN}\n`)
    .replace(/<\/blockquote\s*>/gi, `\n${QUOTE_CLOSE}\n`)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n- ")
    .replace(/<\/(p|div|tr|li|h[1-6]|table|ul|ol|section|article|header|footer)\s*>/gi, "\n")
    .replace(/<(p|div|tr|h[1-6]|table|hr)\b[^>]*>/gi, "\n")
    .replace(/<\/(td|th)\s*>/gi, "\t")
    .replace(/<[^>]+>/g, "");
  s = decodeEntities(s).replace(/\u00a0/g, " ");
  const out: string[] = [];
  let depth = 0;
  for (const raw of s.split(/\r?\n/)) {
    if (raw.trim() === QUOTE_OPEN.trim()) {
      depth++;
      continue;
    }
    if (raw.trim() === QUOTE_CLOSE.trim()) {
      depth = Math.max(0, depth - 1);
      continue;
    }
    const line = raw.replace(/[ \t]+/g, " ").trim();
    out.push(depth > 0 ? `${"> ".repeat(depth)}${line}`.trimEnd() : line);
  }
  return out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ---------- Addresses and headers ---------- */

const EMAIL_IN_TEXT = /[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

/** "Name <a@b.c>", "a@b.c", "Name [mailto:a@b.c]", "\"Name\" <a@b.c>" → name and email. */
export function parseAddress(value: string): { name: string; email: string } {
  const email = (EMAIL_IN_TEXT.exec(value)?.[0] ?? "").toLowerCase();
  const name = value
    .replace(/<[^>]*>|\[mailto:[^\]]*\]|\(mailto:[^)]*\)/gi, "")
    .replace(EMAIL_IN_TEXT, "")
    .replace(/^[\s"'*]+|[\s"'*,;]+$/g, "")
    .trim();
  return { name, email };
}

/** A header value holding several addresses, split on commas or semicolons outside quotes. */
function addressList(value: string | undefined): string[] {
  if (!value) return [];
  const out: string[] = [];
  for (const part of value.split(/[,;](?=(?:[^"]*"[^"]*")*[^"]*$)/)) {
    const { email } = parseAddress(part);
    if (email) out.push(email);
  }
  return out;
}

function headerRecord(raw: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const unfolded = raw.replace(/\r?\n[ \t]+/g, " ");
  for (const line of unfolded.split(/\r?\n/)) {
    const m = /^([A-Za-z0-9-]+):\s*(.*)$/.exec(line);
    if (m && !(m[1]!.toLowerCase() in headers)) headers[m[1]!.toLowerCase()] = m[2]!.trim();
  }
  return headers;
}

const validDate = (value: string | number | undefined) => {
  if (value === undefined || value === "") return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const splitIds = (value: string | undefined) =>
  (value ?? "").match(/<[^>]+>/g) ?? (value ? value.split(/\s+/).filter(Boolean) : []);

const capText = (text: string) => (text.length > MAX_TEXT ? text.slice(0, MAX_TEXT) : text);

/* ---------- .eml ---------- */

function mailboxes(addresses: Address[] | undefined): { name: string; address: string }[] {
  const out: { name: string; address: string }[] = [];
  for (const a of addresses ?? []) {
    if (a.group) out.push(...a.group);
    else if (a.address) out.push({ name: a.name, address: a.address });
  }
  return out;
}

export async function parseEml(bytes: Uint8Array): Promise<ParsedMessage> {
  let email;
  try {
    email = await PostalMime.parse(bytes, { attachmentEncoding: "arraybuffer" });
  } catch {
    throw new EmailFileError("This email file could not be read. Save it again and retry.");
  }
  const headers: Record<string, string> = {};
  for (const h of email.headers) if (!(h.key in headers)) headers[h.key] = h.value;
  if (!email.from && !email.subject && !email.text && !email.html)
    throw new EmailFileError("This file does not look like an email.");
  const from = mailboxes(email.from ? [email.from] : [])[0];
  const text = email.text?.trim() ? email.text : email.html ? htmlToText(email.html) : "";
  return {
    fromName: from?.name ?? "",
    fromEmail: (from?.address ?? "").toLowerCase(),
    to: mailboxes(email.to).map((m) => m.address.toLowerCase()),
    cc: mailboxes(email.cc).map((m) => m.address.toLowerCase()),
    subject: (email.subject ?? "").trim(),
    date: validDate(email.date),
    messageId: email.messageId ?? "",
    inReplyTo: email.inReplyTo ?? "",
    references: splitIds(email.references),
    text: capText(text.replace(/\r\n?/g, "\n").trim()),
    html: email.html
      ? inlineImages(
          email.html,
          email.attachments
            .filter((a) => a.contentId)
            .map((a) => ({
              contentId: a.contentId ?? "",
              type: a.mimeType,
              content:
                a.content instanceof ArrayBuffer
                  ? new Uint8Array(a.content)
                  : a.content instanceof Uint8Array
                    ? a.content
                    : new Uint8Array(),
            })),
        )
      : undefined,
    attachments: email.attachments
      .filter((a) => !a.related || a.disposition === "attachment")
      .map((a) => {
        const content =
          a.content instanceof Uint8Array
            ? a.content
            : a.content instanceof ArrayBuffer
              ? new Uint8Array(a.content)
              : new TextEncoder().encode(a.content);
        return {
          name: a.filename ?? "attachment",
          type: a.mimeType,
          size: content.byteLength,
          content,
        };
      }),
    headers,
  };
}

/* ---------- .msg ---------- */

const isSmtp = (value: string | undefined): value is string =>
  typeof value === "string" && EMAIL_IN_TEXT.test(value) && !value.startsWith("/");

export function parseMsg(bytes: Uint8Array): ParsedMessage {
  let data: FieldsData;
  let reader: MsgReader;
  try {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    reader = new MsgReader(copy.buffer);
    data = reader.getFileData();
  } catch {
    throw new EmailFileError(
      "This Outlook file could not be read. Save the email again and retry.",
    );
  }
  if (!data || (data as { error?: string }).error || data.dataType !== "msg")
    throw new EmailFileError("This file is not an Outlook email (.msg).");
  if (
    !data.subject &&
    !data.senderName &&
    !data.senderEmail &&
    !data.body &&
    !data.bodyHtml &&
    !data.html
  )
    throw new EmailFileError("This Outlook file has no email in it.");
  const headers = headerRecord(data.headers ?? "");
  const recipients = data.recipients ?? [];
  const recipient = (r: FieldsData) =>
    (isSmtp(r.smtpAddress) ? r.smtpAddress : isSmtp(r.email) ? r.email : "").toLowerCase();
  const fromHeader = headers.from ? parseAddress(headers.from) : undefined;
  const fromEmail = isSmtp(data.senderSmtpAddress)
    ? data.senderSmtpAddress
    : isSmtp(data.senderEmail)
      ? data.senderEmail
      : (fromHeader?.email ?? "");
  let html = data.bodyHtml ?? "";
  if (!html && data.html) html = new TextDecoder().decode(data.html);
  const text = data.body?.trim() ? data.body : html ? htmlToText(html) : "";
  const attachments: ParsedAttachment[] = [];
  const inline: InlinePart[] = [];
  for (const att of data.attachments ?? []) {
    if (att.attachmentHidden || (att.pidContentId && html.includes("cid:"))) {
      // A picture shown inside the email (a logo or signature), not a file sent with it.
      if (att.pidContentId)
        try {
          inline.push({
            contentId: att.pidContentId,
            type: att.attachMimeTag ?? "image/png",
            content: reader.getAttachment(att).content,
          });
        } catch {
          // Unreadable picture: the email shows without it.
        }
      if (att.attachmentHidden || html.includes(`cid:${att.pidContentId}`)) continue;
    }
    try {
      const file = reader.getAttachment(att);
      attachments.push({
        name: file.fileName || att.fileName || "attachment",
        type: att.attachMimeTag ?? "application/octet-stream",
        size: file.content.byteLength,
        content: file.content,
      });
    } catch {
      attachments.push({
        name: att.fileName ?? "attachment",
        type: att.attachMimeTag ?? "application/octet-stream",
        size: att.contentLength ?? 0,
      });
    }
  }
  return {
    fromName: (data.senderName ?? fromHeader?.name ?? "").trim(),
    fromEmail: fromEmail.toLowerCase(),
    to: recipients
      .filter((r) => (r.recipType ?? "to") === "to")
      .map(recipient)
      .filter(Boolean),
    cc: recipients
      .filter((r) => r.recipType === "cc")
      .map(recipient)
      .filter(Boolean),
    subject: (data.subject ?? headers.subject ?? "").trim(),
    date:
      validDate(headers.date) ??
      validDate(data.clientSubmitTime) ??
      validDate(data.messageDeliveryTime) ??
      validDate(data.creationTime),
    messageId: headers["message-id"] ?? "",
    inReplyTo: headers["in-reply-to"] ?? "",
    references: splitIds(headers.references),
    text: capText(text.replace(/\r\n?/g, "\n").trim()),
    html: html ? inlineImages(html, inline) : undefined,
    attachments,
    headers,
  };
}

/* ---------- Pasted text ---------- */

const PASTED_HEADER = /^\*?(from|to|cc|subject|date|sent)\*?\s*:\s*(.*)$/i;

/** Email text pasted by the team, optionally starting with From:, To:, Subject:, Date: lines. */
export function parsePasted(text: string): ParsedMessage {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let i = 0;
  while (i < lines.length && !lines[i]!.trim()) i++;
  const found: Record<string, string> = {};
  for (; i < lines.length; i++) {
    const m = PASTED_HEADER.exec(lines[i]!.trim());
    if (!m) break;
    const key = m[1]!.toLowerCase() === "sent" ? "date" : m[1]!.toLowerCase();
    if (!(key in found)) found[key] = m[2]!.trim();
  }
  // Only treat the top lines as headers if a From or Subject line was among them.
  const hasHeaders = "from" in found || "subject" in found;
  const body = (hasHeaders ? lines.slice(i) : lines).join("\n").trim();
  const from = found.from ? parseAddress(found.from) : { name: "", email: "" };
  return {
    fromName: hasHeaders ? from.name : "",
    fromEmail: hasHeaders ? from.email : "",
    to: hasHeaders ? addressList(found.to) : [],
    cc: hasHeaders ? addressList(found.cc) : [],
    subject: hasHeaders ? (found.subject ?? "") : "",
    date: hasHeaders ? validDate(found.date) : undefined,
    messageId: "",
    inReplyTo: "",
    references: [],
    text: capText(body),
    attachments: [],
    headers: {},
  };
}

/* ---------- Uploads ---------- */

const OLE_SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];

/** An uploaded file: .eml, .msg or .txt, by extension, or by its content when that is unclear. */
export async function parseUpload(fileName: string, bytes: Uint8Array): Promise<ParsedMessage> {
  if (bytes.byteLength === 0) throw new EmailFileError("The file is empty.");
  const ext = /\.([a-z0-9]+)$/i.exec(fileName)?.[1]?.toLowerCase() ?? "";
  const isOle = OLE_SIGNATURE.every((b, i) => bytes[i] === b);
  if (ext === "msg" || isOle) {
    if (!isOle) throw new EmailFileError("This file is not an Outlook email (.msg).");
    return parseMsg(bytes);
  }
  const head = new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(0, 4000));
  const looksLikeEml =
    /^(from|received|return-path|mime-version|subject|date|message-id|delivered-to|to|x-[a-z-]+):/im.test(
      head,
    ) && /^(mime-version|received|message-id|content-type|date):/im.test(head);
  if (ext === "eml" || ext === "mht" || (ext !== "txt" && looksLikeEml)) return parseEml(bytes);
  if (ext === "txt" || ext === "text") {
    if (looksLikeEml) return parseEml(bytes);
    return parsePasted(new TextDecoder().decode(bytes));
  }
  throw new EmailFileError(
    "This file is not an email. Upload a .eml or .msg file saved from Outlook or Gmail, or paste the email text.",
  );
}

/* ---------- Threads ---------- */

export interface ThreadPart {
  fromName: string;
  fromEmail: string;
  date: string;
  text: string;
  forwarded: boolean;
}

const ORIGINAL_MARKER = /^[\s>]*-{2,}\s*original message\s*-{2,}\s*$/i;
const FORWARD_MARKER =
  /^[\s>]*(?:-{2,}\s*forwarded message\s*-{2,}|begin forwarded message:?|-{2,}\s*forwarded by .*-{2,})\s*$/i;
const WROTE = /^[\s>]*on\s+(.+?)\s+wrote:\s*$/i;
const HEADER_LINE = /^[\s>]*\*?(from|sent|date|to|cc|subject)\*?\s*:\s*(.*)$/i;

const stripQuote = (line: string) => line.replace(/^\s*>\s?/, "");

function cleanPartText(lines: string[]): string {
  const text = lines
    .join("\n")
    .replace(/^\s*\n/, "")
    .replace(/\s+$/, "");
  return text.length > MAX_PART ? text.slice(0, MAX_PART) : text;
}

/** Reads a header block (From/Sent/To/Subject …) starting at line `start`. */
function readHeaderBlock(lines: string[], start: number) {
  const values: Record<string, string> = {};
  let i = start;
  // Gmail leaves a blank line between the marker and the block.
  while (i < lines.length && !stripQuote(lines[i]!).trim() && i - start < 2) i++;
  for (; i < lines.length; i++) {
    const m = HEADER_LINE.exec(lines[i]!);
    if (!m) break;
    const key = m[1]!.toLowerCase() === "sent" ? "date" : m[1]!.toLowerCase();
    if (!(key in values)) values[key] = m[2]!.trim();
  }
  return { values, next: i };
}

/** True when line i starts an Outlook-style header block (From: then Sent:/Date: soon after). */
function isOutlookBlock(lines: string[], i: number) {
  const first = HEADER_LINE.exec(lines[i]!);
  if (!first || first[1]!.toLowerCase() !== "from") return false;
  let sawDate = false;
  let sawOther = false;
  for (let j = i + 1; j < Math.min(lines.length, i + 6); j++) {
    const m = HEADER_LINE.exec(lines[j]!);
    if (!m) break;
    const key = m[1]!.toLowerCase();
    if (key === "sent" || key === "date") sawDate = true;
    else sawOther = true;
  }
  return sawDate && sawOther;
}

interface Marker {
  index: number;
  next: number;
  fromName: string;
  fromEmail: string;
  date: string;
  forwarded: boolean;
  quoted: boolean;
}

function findMarker(lines: string[]): Marker | undefined {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const forward = FORWARD_MARKER.test(line);
    if (forward || ORIGINAL_MARKER.test(line)) {
      const { values, next } = readHeaderBlock(lines, i + 1);
      const from = parseAddress(values.from ?? "");
      return {
        index: i,
        next,
        fromName: from.name,
        fromEmail: from.email,
        date: values.date ?? "",
        forwarded: forward,
        quoted: false,
      };
    }
    // Gmail wraps "On …, Name <email> wrote:" over two lines at times.
    let wrote = WROTE.exec(line);
    let span = 1;
    if (!wrote && /^[\s>]*on\s/i.test(line) && i + 1 < lines.length) {
      wrote = WROTE.exec(`${line.trimEnd()} ${stripQuote(lines[i + 1]!).trim()}`);
      span = 2;
    }
    if (wrote) {
      const body = wrote[1]!;
      const from = parseAddress(body);
      // "On Tue, 23 Dec 2026 at 17:02, Name <email>": the date is before the last comma.
      const nameStart = body.lastIndexOf(",", from.email ? body.indexOf(from.email) : body.length);
      const date = nameStart > 0 ? body.slice(0, nameStart).trim() : "";
      const name =
        from.name && nameStart > 0 ? parseAddress(body.slice(nameStart + 1)).name : from.name;
      return {
        index: i,
        next: i + span,
        fromName: name,
        fromEmail: from.email,
        date,
        forwarded: false,
        quoted: true,
      };
    }
    if (i > 0 || lines.length > 1) {
      if (isOutlookBlock(lines, i)) {
        const { values, next } = readHeaderBlock(lines, i);
        const from = parseAddress(values.from ?? "");
        return {
          index: i,
          next,
          fromName: from.name,
          fromEmail: from.email,
          date: values.date ?? "",
          forwarded: false,
          quoted: false,
        };
      }
    }
  }
  return undefined;
}

function splitLines(
  lines: string[],
  head: Omit<ThreadPart, "text">,
  depth: number,
  out: ThreadPart[],
) {
  const marker = depth < 30 ? findMarker(lines) : undefined;
  let bodyEnd = marker ? marker.index : lines.length;
  // A ">"-quoted block with no marker above it: an earlier message by someone unknown.
  let quotedStart = -1;
  if (!marker) {
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*>/.test(lines[i]!) && i + 1 < lines.length && /^\s*>/.test(lines[i + 1]!)) {
        quotedStart = i;
        break;
      }
    }
    if (quotedStart >= 0) bodyEnd = quotedStart;
  }
  const text = cleanPartText(lines.slice(0, bodyEnd));
  if (text) out.push({ ...head, text });
  if (marker) {
    let rest = lines.slice(marker.next);
    if (marker.quoted || rest.every((l) => !l.trim() || /^\s*>/.test(l)))
      rest = rest.map(stripQuote);
    else if (rest.filter((l) => l.trim()).every((l) => /^\s*>/.test(l)))
      rest = rest.map(stripQuote);
    splitLines(
      rest,
      {
        fromName: marker.fromName,
        fromEmail: marker.fromEmail,
        date: marker.date,
        forwarded: marker.forwarded,
      },
      depth + 1,
      out,
    );
  } else if (quotedStart >= 0) {
    const quoted: string[] = [];
    let i = quotedStart;
    for (; i < lines.length && (/^\s*>/.test(lines[i]!) || !lines[i]!.trim()); i++)
      quoted.push(stripQuote(lines[i]!));
    splitLines(quoted, { fromName: "", fromEmail: "", date: "", forwarded: false }, depth + 1, out);
    const after = cleanPartText(lines.slice(i));
    // Text after a quote (an inline reply) belongs to the newer message.
    if (after) {
      const newest = out.find((p) => p.fromEmail === head.fromEmail && p.date === head.date);
      if (newest) newest.text = `${newest.text}\n\n${after}`.slice(0, MAX_PART);
      else out.unshift({ ...head, text: after });
    }
  }
}

/** The messages in a body, oldest first; the newest is the message itself. */
export function splitThread(
  message: Pick<ParsedMessage, "fromName" | "fromEmail" | "date" | "text">,
): ThreadPart[] {
  const out: ThreadPart[] = [];
  const lines = message.text.replace(/\r\n?/g, "\n").split("\n");
  splitLines(
    lines,
    {
      fromName: message.fromName,
      fromEmail: message.fromEmail,
      date: message.date ? message.date.toISOString() : "",
      forwarded: false,
    },
    0,
    out,
  );
  if (out.length === 0)
    out.push({
      fromName: message.fromName,
      fromEmail: message.fromEmail,
      date: message.date ? message.date.toISOString() : "",
      text: "",
      forwarded: false,
    });
  return out.reverse();
}
