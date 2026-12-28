import { strToU8, zipSync } from "fflate";

/**
 * A small Excel (.xlsx) writer: plain text cells, a styled header row, column widths, a frozen
 * header, filters and optional drop-down lists. Enough for templates and exports.
 */
export interface SheetSpec {
  name: string;
  columns: { header: string; width: number }[];
  rows: (string | number)[][];
  /** Drop-down lists: column index → allowed values (checked by Excel, typed values still allowed). */
  lists?: Record<number, string[]>;
  /** Plain sheet without the header styling (notes). */
  plain?: boolean;
}

const esc = (s: string) =>
  s
    // Characters XML 1.0 cannot hold (control characters other than tab and newlines).
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function columnLetter(index: number): string {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    out = String.fromCharCode(65 + r) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function cell(ref: string, value: string | number, style: number) {
  if (typeof value === "number") return `<c r="${ref}" s="${style}"><v>${value}</v></c>`;
  return `<c r="${ref}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${esc(value)}</t></is></c>`;
}

type ListKey = { key: string; values: string[] };

function sheetXml(sheet: SheetSpec, index: number, listSheet: string, keys: ListKey[]) {
  const all = sheet.plain ? sheet.rows : [sheet.columns.map((c) => c.header), ...sheet.rows];
  const rows = all
    .map(
      (row, r) =>
        `<row r="${r + 1}">${row
          .map((v, c) => cell(`${columnLetter(c)}${r + 1}`, v, !sheet.plain && r === 0 ? 1 : 2))
          .join("")}</row>`,
    )
    .join("");
  const last = columnLetter(Math.max(0, sheet.columns.length - 1));
  const end = Math.max(all.length, 2);
  const lists = Object.entries(sheet.lists ?? {}).filter(([, values]) => values.length > 0);
  const validations = lists.length
    ? `<dataValidations count="${lists.length}">${lists
        .map(([col, values]) => {
          const letter = columnLetter(Number(col));
          const at = columnLetter(keys.findIndex((k) => k.key === `${index}:${col}`));
          const ref = `'${listSheet}'!$${at}$1:$${at}$${values.length}`;
          return `<dataValidation type="list" allowBlank="1" showErrorMessage="0" sqref="${letter}2:${letter}5000"><formula1>${esc(ref)}</formula1></dataValidation>`;
        })
        .join("")}</dataValidations>`
    : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${
    sheet.plain
      ? ""
      : `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
  }<cols>${sheet.columns
    .map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width}" customWidth="1"/>`)
    .join("")}</cols><sheetData>${rows}</sheetData>${
    sheet.plain ? "" : `<autoFilter ref="A1:${last}${end}"/>`
  }${validations}</worksheet>`;
}

/** Drop-down values live in one hidden sheet, one column per (sheet, column) pair. */
const listKeys = (sheets: SheetSpec[]): ListKey[] =>
  sheets.flatMap((s, si) =>
    Object.entries(s.lists ?? {})
      .filter(([, v]) => v.length > 0)
      .map(([col, values]) => ({ key: `${si}:${col}`, values })),
  );

export function writeXlsx(sheets: SheetSpec[]): Uint8Array {
  const currentKeys = listKeys(sheets);
  const listSheet = "Lists";
  const all = currentKeys.length
    ? [
        ...sheets,
        {
          name: listSheet,
          columns: currentKeys.map(() => ({ header: "", width: 30 })),
          rows: Array.from(
            { length: Math.max(...currentKeys.map((k) => k.values.length)) },
            (_, r) => currentKeys.map((k) => k.values[r] ?? ""),
          ),
          plain: true,
        } satisfies SheetSpec,
      ]
    : sheets;
  const hidden = currentKeys.length ? all.length - 1 : -1;
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${all
        .map(
          (_, i) =>
            `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
        )
        .join(
          "",
        )}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    ),
    "_rels/.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ),
    "xl/workbook.xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${all
        .map(
          (s, i) =>
            `<sheet name="${esc(s.name)}" sheetId="${i + 1}"${i === hidden ? ' state="hidden"' : ""} r:id="rId${i + 1}"/>`,
        )
        .join("")}</sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${all
        .map(
          (_, i) =>
            `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
        )
        .join(
          "",
        )}<Relationship Id="rId${all.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ),
    "xl/styles.xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF204B8A"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"><alignment vertical="center" wrapText="1"/></xf><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>`,
    ),
  };
  all.forEach((s, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(sheetXml(s, i, listSheet, currentKeys));
  });
  return zipSync(files);
}
