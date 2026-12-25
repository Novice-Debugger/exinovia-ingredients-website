import { readSpreadsheet } from "@/lib/admin/supplier-import";
import { parseAmount } from "@/lib/admin/supplier-values";

/**
 * Reads a supplier's price list sent as an attachment (.xlsx or .csv): product name, CAS number,
 * price and unit, from whichever columns look like them. Used to offer "Capture as supplier".
 */

export interface PriceListRow {
  name: string;
  cas: string;
  price?: number;
  unit: string;
}

const cell = (v: unknown) =>
  v === null || v === undefined ? "" : String(v).replace(/\s+/g, " ").trim();

const isSpreadsheet = (name: string) => /\.(xlsx|csv|tsv)$/i.test(name);

function columns(header: string[]) {
  const find = (pattern: RegExp, avoid?: RegExp) =>
    header.findIndex((h) => pattern.test(h) && !(avoid && avoid.test(h)));
  return {
    name: find(
      /product|item|ingredient|material|description|chemical|name/,
      /supplier|company|vendor|party|cas|code/,
    ),
    cas: find(/\bcas\b/),
    price: find(/price|rate|cost/),
    unit: find(/\bunit\b|uom|\bper\b|pack/),
  };
}

export function readPriceList(fileName: string, bytes: Uint8Array, max = 300): PriceListRow[] {
  if (!isSpreadsheet(fileName)) return [];
  let sheets;
  try {
    sheets = readSpreadsheet(fileName, bytes);
  } catch {
    return [];
  }
  for (const sheet of sheets) {
    for (let r = 0; r < Math.min(sheet.rows.length, 15); r++) {
      const header = (sheet.rows[r] ?? []).map((h) => cell(h).toLowerCase());
      const col = columns(header);
      if (col.name < 0 || (col.cas < 0 && col.price < 0)) continue;
      const rows: PriceListRow[] = [];
      for (const raw of sheet.rows.slice(r + 1)) {
        const name = cell(raw[col.name]);
        if (!name) continue;
        rows.push({
          name: name.slice(0, 200),
          cas: col.cas >= 0 ? cell(raw[col.cas]).slice(0, 20) : "",
          price: col.price >= 0 ? parseAmount(cell(raw[col.price])) : undefined,
          unit: col.unit >= 0 ? cell(raw[col.unit]).slice(0, 20) || "kg" : "kg",
        });
        if (rows.length >= max) break;
      }
      if (rows.length) return rows;
    }
  }
  return [];
}

/** The rows of the first readable price list among the attachments. */
export function priceListFrom(attachments: { name: string; content?: Uint8Array }[]) {
  for (const a of attachments) {
    if (!a.content || !isSpreadsheet(a.name)) continue;
    const rows = readPriceList(a.name, a.content);
    if (rows.length) return rows;
  }
  return undefined;
}
