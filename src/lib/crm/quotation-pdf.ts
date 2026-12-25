import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { formatInr, lineAmount, quotationTotals, type QuoteLine } from "./quotation-math";

/**
 * The customer's copy of a quotation as an A4 PDF. Uses the standard Helvetica fonts (WinAnsi), so
 * text is sanitised first and amounts are written "INR 1,250.00". Suppliers and costs are never
 * part of the input, so they can never appear on the customer's copy.
 */

export interface CompanyDetails {
  name: string;
  address: string;
  gstin: string;
  phone: string;
  email: string;
  website: string;
  bankDetails: string;
}

export interface QuotationPdfInput {
  number: string;
  date: Date;
  /** ISO date. */
  validUntil?: string;
  enquiryReference: string;
  company: CompanyDetails;
  customer: { name: string; organisation: string; email: string; phone: string; deliverTo: string };
  lines: QuoteLine[];
  terms: string;
  notes: string;
}

const replacements: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201a": "'",
  "\u201b": "'",
  "\u201c": '"',
  "\u201d": '"',
  "\u201e": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\u2212": "-",
  "\u2026": "...",
  "\u2022": "-",
  "\u20b9": "INR ",
  "\u00a0": " ",
  "\u2009": " ",
  "\u202f": " ",
  "\u2122": "TM",
};

/** Keeps printable ASCII and Latin-1; maps common typography; anything else becomes "?". */
export function toWinAnsi(text: string): string {
  let out = "";
  for (const char of text.normalize("NFC")) {
    const code = char.codePointAt(0)!;
    if (char in replacements) out += replacements[char];
    else if (char === "\t") out += " ";
    else if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa1 && code <= 0xff)) out += char;
    else out += "?";
  }
  return out;
}

const NAVY = rgb(0x16 / 255, 0x32 / 255, 0x5c / 255);
const INK = rgb(0.12, 0.14, 0.2);
const GREY = rgb(0.42, 0.45, 0.52);
const LINE = rgb(0.85, 0.87, 0.91);
const HEAD = rgb(0.95, 0.96, 0.98);

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 42;
const FOOTER_SPACE = 40;

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);

const formatIsoDate = (iso: string) => {
  const date = new Date(`${iso.slice(0, 10)}T12:00:00+05:30`);
  return Number.isNaN(date.getTime()) ? iso : formatDate(date);
};

const formatQty = (n: number) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 }).format(n);

/** Splits text into lines no wider than `width`, keeping paragraph breaks. */
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of toWinAnsi(text).split(/\r?\n/)) {
    const words = paragraph.split(/ +/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (let word of words) {
      // Break words longer than the column.
      while (font.widthOfTextAtSize(word, size) > width) {
        let cut = word.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(word.slice(0, cut), size) > width) cut--;
        if (current) {
          lines.push(current);
          current = "";
        }
        lines.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= width) current = candidate;
      else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export async function renderQuotationPdf(input: QuotationPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  doc.setTitle(toWinAnsi(input.number));
  doc.setSubject(toWinAnsi(`Quotation for enquiry ${input.enquiryReference}`));
  if (input.company.name) doc.setAuthor(toWinAnsi(input.company.name));
  doc.setCreator("Exinovia CRM");
  doc.setProducer("Exinovia CRM");
  doc.setCreationDate(input.date);

  let page: PDFPage = doc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const text = (
    value: string,
    x: number,
    yPos: number,
    opts: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; align?: "right" } = {},
  ) => {
    const font = opts.font ?? regular;
    const size = opts.size ?? 9.5;
    const safe = toWinAnsi(value);
    const left = opts.align === "right" ? x - font.widthOfTextAtSize(safe, size) : x;
    page.drawText(safe, { x: left, y: yPos, font, size, color: opts.color ?? INK });
  };

  /* ---------- Header band ---------- */
  const bandH = 64;
  page.drawRectangle({ x: 0, y: PAGE_H - bandH, width: PAGE_W, height: bandH, color: NAVY });
  text(input.company.name || "Quotation", MARGIN, PAGE_H - 40, {
    font: bold,
    size: 17,
    color: rgb(1, 1, 1),
  });
  text("QUOTATION", PAGE_W - MARGIN, PAGE_H - 40, {
    font: bold,
    size: 15,
    color: rgb(1, 1, 1),
    align: "right",
  });
  y = PAGE_H - bandH - 22;

  /* ---------- Company (left) and quotation details (right) ---------- */
  const leftWidth = 270;
  const companyLines: { value: string; font?: PDFFont }[] = [];
  for (const line of wrap(input.company.address, regular, 9, leftWidth))
    companyLines.push({ value: line });
  if (input.company.gstin) companyLines.push({ value: `GSTIN: ${input.company.gstin}` });
  if (input.company.phone) companyLines.push({ value: `Phone: ${input.company.phone}` });
  if (input.company.email) companyLines.push({ value: `Email: ${input.company.email}` });
  if (input.company.website) companyLines.push({ value: input.company.website });

  const details: [string, string][] = [
    ["Quotation", input.number],
    ["Date", formatDate(input.date)],
  ];
  if (input.validUntil) details.push(["Valid until", formatIsoDate(input.validUntil)]);
  details.push(["Your enquiry", input.enquiryReference]);

  const top = y;
  companyLines.forEach((line, i) =>
    text(line.value, MARGIN, top - i * 13, { size: 9, color: GREY }),
  );
  details.forEach(([label, value], i) => {
    text(label, PAGE_W - MARGIN - 150, top - i * 14, { size: 9, color: GREY });
    text(value, PAGE_W - MARGIN, top - i * 14, { font: bold, size: 9.5, align: "right" });
  });
  y = top - Math.max(companyLines.length * 13, details.length * 14) - 14;

  /* ---------- Customer ---------- */
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: PAGE_W - MARGIN, y },
    thickness: 0.7,
    color: LINE,
  });
  y -= 18;
  text("QUOTATION FOR", MARGIN, y, { font: bold, size: 8, color: GREY });
  y -= 14;
  const c = input.customer;
  const customerLines = [
    c.organisation && c.name ? `${c.name}, ${c.organisation}` : c.organisation || c.name,
    [c.email, c.phone].filter(Boolean).join(" \u00b7 "),
    c.deliverTo ? `Deliver to: ${c.deliverTo}` : "",
  ].filter(Boolean);
  customerLines.forEach((line, i) => {
    for (const part of wrap(
      line,
      i === 0 ? bold : regular,
      i === 0 ? 10.5 : 9.5,
      PAGE_W - 2 * MARGIN,
    )) {
      text(part, MARGIN, y, { font: i === 0 ? bold : regular, size: i === 0 ? 10.5 : 9.5 });
      y -= 14;
    }
  });
  y -= 10;

  /* ---------- Table ---------- */
  const cols = {
    no: MARGIN + 4,
    item: MARGIN + 24,
    itemWidth: 230,
    qty: MARGIN + 320, // right edge
    rate: MARGIN + 400,
    gst: MARGIN + 445,
    amount: PAGE_W - MARGIN - 4,
  };
  const tableHeader = () => {
    page.drawRectangle({
      x: MARGIN,
      y: y - 6,
      width: PAGE_W - 2 * MARGIN,
      height: 20,
      color: HEAD,
    });
    const o = { font: bold, size: 8, color: GREY };
    text("#", cols.no, y, o);
    text("ITEM", cols.item, y, o);
    text("QTY", cols.qty, y, { ...o, align: "right" });
    text("RATE", cols.rate, y, { ...o, align: "right" });
    text("GST %", cols.gst, y, { ...o, align: "right" });
    text("AMOUNT", cols.amount, y, { ...o, align: "right" });
    y -= 22;
  };
  const newPage = () => {
    page = doc.addPage([PAGE_W, PAGE_H]);
    y = PAGE_H - MARGIN;
  };
  const ensure = (height: number, withHeader: boolean) => {
    if (y - height < MARGIN + FOOTER_SPACE) {
      newPage();
      if (withHeader) tableHeader();
    }
  };

  tableHeader();
  input.lines.forEach((line, index) => {
    const descLines = wrap(line.description || "-", bold, 9.5, cols.itemWidth);
    const detailLines = line.details ? wrap(line.details, regular, 8, cols.itemWidth) : [];
    const height = descLines.length * 12 + detailLines.length * 10.5 + 8;
    ensure(height, true);
    const rowTop = y;
    text(String(index + 1), cols.no, rowTop, { size: 9, color: GREY });
    descLines.forEach((d, i) => text(d, cols.item, rowTop - i * 12, { font: bold, size: 9.5 }));
    detailLines.forEach((d, i) =>
      text(d, cols.item, rowTop - descLines.length * 12 - i * 10.5, { size: 8, color: GREY }),
    );
    const qty =
      line.kind === "charge" && line.quantity === undefined
        ? "1"
        : `${formatQty(line.quantity ?? 1)}${line.kind === "product" && line.unit ? ` ${line.unit}` : ""}`;
    text(qty, cols.qty, rowTop, { size: 9.5, align: "right" });
    text(
      line.price === undefined ? "-" : formatInr(line.price, { symbol: false }),
      cols.rate,
      rowTop,
      {
        size: 9.5,
        align: "right",
      },
    );
    text(`${line.gstPct}%`, cols.gst, rowTop, { size: 9.5, align: "right" });
    text(formatInr(lineAmount(line), { symbol: false }), cols.amount, rowTop, {
      size: 9.5,
      align: "right",
    });
    y = rowTop - height + 2;
    page.drawLine({
      start: { x: MARGIN, y: y + 6 },
      end: { x: PAGE_W - MARGIN, y: y + 6 },
      thickness: 0.5,
      color: LINE,
    });
    y -= 8;
  });

  /* ---------- Totals ---------- */
  const totals = quotationTotals(input.lines);
  const totalRows: [string, string, boolean][] = [
    ["Subtotal", formatInr(totals.subtotal, { symbol: false }), false],
    ...totals.byRate
      .filter((r) => r.rate > 0)
      .map((r): [string, string, boolean] => [
        `GST ${r.rate}%`,
        formatInr(r.gst, { symbol: false }),
        false,
      ]),
    ["Total", formatInr(totals.total, { symbol: false }), true],
  ];
  ensure(totalRows.length * 16 + 10, false);
  y -= 4;
  for (const [label, value, strong] of totalRows) {
    if (strong) {
      page.drawLine({
        start: { x: PAGE_W - MARGIN - 200, y: y + 11 },
        end: { x: PAGE_W - MARGIN, y: y + 11 },
        thickness: 0.7,
        color: LINE,
      });
      y -= 3;
    }
    text(label, PAGE_W - MARGIN - 200, y, {
      font: strong ? bold : regular,
      size: strong ? 11 : 9.5,
      color: strong ? INK : GREY,
    });
    text(value, cols.amount, y, {
      font: strong ? bold : regular,
      size: strong ? 11 : 9.5,
      align: "right",
    });
    y -= 16;
  }
  y -= 10;

  /* ---------- Notes, terms, bank details ---------- */
  const section = (title: string, body: string) => {
    if (!body.trim()) return;
    const lines = wrap(body.trim(), regular, 9, PAGE_W - 2 * MARGIN);
    ensure(30, false);
    text(title.toUpperCase(), MARGIN, y, { font: bold, size: 8, color: GREY });
    y -= 14;
    for (const line of lines) {
      ensure(12, false);
      text(line, MARGIN, y, { size: 9 });
      y -= 12;
    }
    y -= 10;
  };
  section("Notes", input.notes);
  section("Terms", input.terms);
  section("Bank details", input.company.bankDetails);

  /* ---------- Footer on every page ---------- */
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const footer = toWinAnsi(
      [`Page ${i + 1} of ${pages.length}`, input.company.name, "Ingredient Partner"]
        .filter(Boolean)
        .join(" \u00b7 "),
    );
    const size = 8;
    p.drawLine({
      start: { x: MARGIN, y: MARGIN + 6 },
      end: { x: PAGE_W - MARGIN, y: MARGIN + 6 },
      thickness: 0.5,
      color: LINE,
    });
    p.drawText(footer, {
      x: (PAGE_W - regular.widthOfTextAtSize(footer, size)) / 2,
      y: MARGIN - 8,
      font: regular,
      size,
      color: GREY,
    });
  });

  return doc.save();
}
