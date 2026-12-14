// Minimal .xlsx reader: returns each worksheet's cell values (text or number) as rows of strings.
// Enough for plain data sheets such as the ingredient master; ignores styles, formulas and dates.
import { strFromU8, unzipSync } from "fflate";

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** Decodes XML character and entity references. */
export function decodeXml(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, ref) => {
    if (ref[0] === "#") {
      const code =
        ref[1] === "x" || ref[1] === "X" ? parseInt(ref.slice(2), 16) : Number(ref.slice(1));
      return String.fromCodePoint(code);
    }
    return ENTITIES[ref] ?? match;
  });
}

/** Joins the text runs of a shared or inline string, skipping phonetic hints. */
const runText = (xml) =>
  decodeXml(
    [...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)]
      .map((m) => m[1])
      .join(""),
  );

const attr = (attrs, name) => attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];

/** Zero-based column index of a cell reference such as "B12". */
export function columnIndex(ref) {
  let index = 0;
  for (const ch of ref.match(/^[A-Z]+/)[0]) index = index * 26 + (ch.charCodeAt(0) - 64);
  return index - 1;
}

function parseSheet(xml, shared) {
  const rows = [];
  for (const [, rowAttrs, body = ""] of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const rowNumber = Number(attr(rowAttrs, "r") ?? rows.length + 1);
    const cells = [];
    for (const [, cellAttrs, inner = ""] of body.matchAll(
      /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
    )) {
      const ref = attr(cellAttrs, "r");
      const col = ref ? columnIndex(ref) : cells.length;
      const type = attr(cellAttrs, "t");
      const v = inner.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      let value = null;
      if (type === "s" && v !== undefined) value = shared[Number(v)] ?? null;
      else if (type === "inlineStr") value = runText(inner);
      else if (v !== undefined) value = decodeXml(v);
      cells[col] = value;
    }
    rows[rowNumber - 1] = Array.from(cells, (c) => c ?? null);
  }
  return Array.from(rows, (r) => r ?? []);
}

/**
 * Reads an .xlsx file's bytes into `{ [sheetName]: string[][] }`.
 * @param {Uint8Array} bytes
 * @returns {Record<string, (string | null)[][]>}
 */
export function readXlsx(bytes) {
  const files = unzipSync(bytes, {
    filter: (file) =>
      (file.name.startsWith("xl/") && file.name.endsWith(".xml")) || file.name.endsWith(".rels"),
  });
  const read = (path) => (files[path] ? strFromU8(files[path]) : undefined);
  const workbook = read("xl/workbook.xml");
  const rels = read("xl/_rels/workbook.xml.rels");
  if (!workbook || !rels) throw new Error("Not an Excel workbook (.xlsx)");

  const targets = new Map(
    [...rels.matchAll(/<Relationship\b([^>]*)\/?>/g)].map(([, a]) => [
      attr(a, "Id"),
      attr(a, "Target"),
    ]),
  );
  const shared = [...(read("xl/sharedStrings.xml") ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(
    (m) => runText(m[1]),
  );

  const sheets = {};
  for (const [, a] of workbook.matchAll(/<sheet\b([^>]*)\/?>/g)) {
    const target = targets.get(attr(a, "r:id"));
    if (!target) continue;
    const path = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
    const xml = read(path);
    if (xml) sheets[decodeXml(attr(a, "name"))] = parseSheet(xml, shared);
  }
  return sheets;
}
