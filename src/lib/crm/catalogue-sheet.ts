import {
  changedProductFields,
  normaliseModelProduct,
  uniqueSlug,
  type CatalogModel,
  type ModelProduct,
} from "@/lib/catalog/model";
import type { ProductData } from "@/lib/catalog/schema";
import { writeXlsx } from "@/lib/xlsx-write";

/**
 * The catalogue spreadsheet: one row per ingredient. Downloading gives the current draft catalogue
 * in this format; uploading the same format adds and updates ingredients (never removes them).
 */

type Field =
  | "slug"
  | "name"
  | "category"
  | "inci"
  | "cas"
  | "form"
  | "publicNames"
  | "crmNames"
  | "industries"
  | "uses"
  | "specifications"
  | "optionLabel"
  | "optionValues"
  | "formulatedWith"
  | "alsoUsedWith";

export const SHEET_COLUMNS: { field: Field; header: string; width: number; also?: string[] }[] = [
  { field: "slug", header: "Web address", width: 30, also: ["slug", "address", "url"] },
  { field: "name", header: "Name", width: 38, also: ["ingredient", "ingredient name", "product"] },
  { field: "category", header: "Category", width: 22 },
  { field: "inci", header: "INCI", width: 30, also: ["inci name"] },
  { field: "cas", header: "CAS", width: 16, also: ["cas no", "cas number"] },
  { field: "form", header: "Form", width: 14 },
  {
    field: "publicNames",
    header: "Also known as",
    width: 30,
    also: ["other names", "alternate names", "alternative names", "aka"],
  },
  { field: "crmNames", header: "CRM-only names", width: 30, also: ["crm names"] },
  { field: "industries", header: "Industries", width: 34 },
  { field: "uses", header: "Uses", width: 40, also: ["applications"] },
  { field: "specifications", header: "Specifications", width: 40, also: ["specs"] },
  { field: "optionLabel", header: "Pack option name", width: 18, also: ["option name"] },
  { field: "optionValues", header: "Pack option values", width: 26, also: ["option values"] },
  { field: "formulatedWith", header: "Formulated with", width: 30 },
  { field: "alsoUsedWith", header: "Also used with", width: 30 },
];

/** Where a “Label: Value” specification splits: at “: ” first, as labels may hold a colon (“C18:1”). */
export const specSplit = (line: string) => {
  const spaced = line.indexOf(": ");
  return spaced > 0 ? spaced : line.indexOf(":");
};

const LIST_SEP = /\s*(?:;|\n)\s*/;
const join = (values: string[] | undefined) => (values ?? []).join("; ");

/** Excel workbook of the catalogue (current drafts included), with a sheet of instructions. */
export function catalogueToXlsx(model: CatalogModel): Uint8Array {
  const segmentLabel = new Map(model.segments.map((s) => [s.id, s.label]));
  const industryName = new Map(model.industries.map((i) => [i.id, i.name]));
  const productName = (slug: string) => model.products.get(slug)?.product.name ?? slug;
  const rows = [...model.products.values()]
    .sort(
      (a, b) =>
        model.segments.findIndex((s) => s.id === a.category) -
          model.segments.findIndex((s) => s.id === b.category) ||
        a.product.name.localeCompare(b.product.name),
    )
    .map(({ category, product: p, publicNames, crmNames }) => [
      p.slug,
      p.name,
      segmentLabel.get(category) ?? category,
      p.inci ?? "",
      p.cas ?? "",
      p.form ?? "",
      join(publicNames),
      join(crmNames),
      join(p.industries.map((id) => industryName.get(id) ?? id)),
      join(p.uses),
      p.specifications.map((s) => `${s.label}: ${s.value}`).join("\n"),
      p.options?.label ?? "",
      join(p.options?.values),
      join(p.formulatedWith.map(productName)),
      join(p.alsoUsedWith),
    ]);
  const notes = [
    ["Website catalogue: how to use this file"],
    [""],
    [
      "One row per ingredient. Upload it in the CRM (Website catalogue → Excel) to add or update ingredients.",
    ],
    ["Nothing goes on the website until someone clicks “Make it live on website” in the CRM."],
    [""],
    ["Add an ingredient: leave Web address blank and fill in at least Name and Category."],
    [
      "Update an ingredient: keep its Web address and change the cells you want. Blank cells keep what is saved.",
    ],
    [
      "Removing is done in the CRM (tick the ingredients, then Remove selected), never by deleting rows here.",
    ],
    [""],
    [
      "Lists (Also known as, CRM-only names, Industries, Uses, Pack option values, Formulated with, Also used with): separate values with “;”.",
    ],
    [
      "Specifications: one per line inside the cell (Alt+Enter), written as “Label: Value”, e.g. “Assay: 98%”.",
    ],
    ["Category: pick from the drop-down. Industries: use the names below."],
    ["Formulated with: names (or web addresses) of other ingredients in the catalogue."],
    [
      "Also known as is shown on the website; CRM-only names are never shown and only help the CRM recognise the ingredient.",
    ],
    [""],
    [`Categories: ${model.segments.map((s) => s.label).join(", ")}`],
    [`Industries: ${model.industries.map((i) => i.name).join(", ")}`],
  ];
  return writeXlsx([
    {
      name: "Ingredients",
      columns: SHEET_COLUMNS.map(({ header, width }) => ({ header, width })),
      rows,
      lists: { 2: model.segments.map((s) => s.label) },
    },
    { name: "How to use", columns: [{ header: "", width: 140 }], rows: notes, plain: true },
  ]);
}

const headerKey = (value: unknown) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/\(.*?\)|\*/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const FIELD_BY_HEADER = new Map<string, Field>(
  SHEET_COLUMNS.flatMap((c) =>
    [c.header, ...(c.also ?? [])].map((h) => [headerKey(h), c.field] as const),
  ),
);

const nameKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "");
const clean = (value: unknown) =>
  String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .trim();

export interface SheetChange {
  slug: string;
  action: "add" | "update";
  name: string;
  category: string;
  /** Changed field labels, for updates. */
  fields: string[];
  item: ModelProduct;
}

export interface ParsedCatalogueSheet {
  sheet: string;
  dataRows: number;
  columns: { header: string; field: Field }[];
  ignoredColumns: string[];
  changes: SheetChange[];
  unchanged: number;
  problems: string[];
}

export class CatalogueSheetError extends Error {}

/** Reads uploaded sheets against the draft catalogue. Rows with problems are left out, and said why. */
export function parseCatalogueSheet(
  sheets: { name: string; rows: (string | null)[][] }[],
  model: CatalogModel,
): ParsedCatalogueSheet {
  let found:
    | { sheet: string; rows: (string | null)[][]; header: number; fields: (Field | undefined)[] }
    | undefined;
  for (const sheet of sheets) {
    for (let r = 0; r < Math.min(sheet.rows.length, 10); r++) {
      const fields = (sheet.rows[r] ?? []).map((h) => FIELD_BY_HEADER.get(headerKey(h)));
      if (fields.includes("name") || fields.includes("slug")) {
        found = { sheet: sheet.name, rows: sheet.rows, header: r, fields };
        break;
      }
    }
    if (found) break;
  }
  if (!found)
    throw new CatalogueSheetError(
      "No “Name” column was found. Download the catalogue file and use its columns.",
    );

  const headerRow = found.rows[found.header] ?? [];
  const columns = found.fields
    .map((field, i) => (field ? { header: clean(headerRow[i]), field } : undefined))
    .filter((c): c is { header: string; field: Field } => Boolean(c));
  const ignoredColumns = headerRow
    .map((h, i) => (found!.fields[i] ? "" : clean(h)))
    .filter(Boolean);

  const segmentFor = new Map<string, string>();
  for (const s of model.segments)
    for (const v of [s.id, s.label, s.name, s.shortLabel, s.listLabel ?? ""])
      if (v) segmentFor.set(nameKey(v), s.id);
  const industryFor = new Map<string, string>();
  for (const i of model.industries)
    for (const v of [i.id, i.name]) industryFor.set(nameKey(v), i.id);

  const working = new Map(model.products);
  const slugByName = new Map<string, string>();
  for (const [slug, p] of working) slugByName.set(nameKey(p.product.name), slug);
  const touched = new Map<string, { action: "add" | "update"; rows: number[] }>();
  const pendingLinks: { slug: string; row: number; names: string[] }[] = [];
  const problems: string[] = [];
  let dataRows = 0;

  for (let r = found.header + 1; r < found.rows.length; r++) {
    const raw = found.rows[r] ?? [];
    const cells: Partial<Record<Field, string>> = {};
    found.fields.forEach((field, i) => {
      if (field) cells[field] = clean(raw[i]);
    });
    if (!Object.values(cells).some(Boolean)) continue;
    dataRows++;
    const rowNo = r + 1;
    const say = (text: string) => problems.push(`Row ${rowNo}: ${text}`);

    let slug = cells.slug?.toLowerCase();
    let existing = slug ? working.get(slug) : undefined;
    if (slug && !existing) {
      say(
        `no ingredient has the web address “${cells.slug}”. Leave Web address blank to add a new one.`,
      );
      continue;
    }
    if (!slug && cells.name) {
      slug = slugByName.get(nameKey(cells.name));
      existing = slug ? working.get(slug) : undefined;
    }

    let category = existing?.category;
    if (cells.category) {
      const id = segmentFor.get(nameKey(cells.category));
      if (!id) {
        say(`unknown category “${cells.category}”. Use one from the drop-down.`);
        continue;
      }
      category = id;
    }
    if (!existing) {
      if (!cells.name) {
        say("a new ingredient needs a Name.");
        continue;
      }
      if (!category) {
        say(`“${cells.name}” needs a Category.`);
        continue;
      }
    }

    const base: ProductData = existing
      ? structuredClone(existing.product)
      : {
          slug: uniqueSlug(cells.name!, (s) => working.has(s)),
          name: cells.name!,
          industries: [],
          uses: [],
          specifications: [],
          formulatedWith: [],
          alsoUsedWith: [],
        };
    const item: ModelProduct = {
      category: category!,
      product: base,
      publicNames: [...(existing?.publicNames ?? [])],
      crmNames: [...(existing?.crmNames ?? [])],
    };
    const list = (value: string) =>
      value
        .split(LIST_SEP)
        .map((v) => v.trim())
        .filter(Boolean);

    if (cells.name) item.product.name = cells.name;
    if (cells.inci) item.product.inci = cells.inci;
    if (cells.cas) item.product.cas = cells.cas;
    if (cells.form) item.product.form = cells.form;
    if (cells.publicNames) item.publicNames = list(cells.publicNames);
    if (cells.crmNames) item.crmNames = list(cells.crmNames);
    if (cells.uses) item.product.uses = list(cells.uses);
    if (cells.alsoUsedWith) item.product.alsoUsedWith = list(cells.alsoUsedWith);
    if (cells.industries) {
      const ids: string[] = [];
      for (const name of list(cells.industries)) {
        const id = industryFor.get(nameKey(name));
        if (id) {
          if (!ids.includes(id)) ids.push(id);
        } else say(`unknown industry “${name}” left out.`);
      }
      item.product.industries = ids;
    }
    if (cells.specifications) {
      const specs: { label: string; value: string }[] = [];
      for (const line of cells.specifications
        .split(/\n|\s\|\s/)
        .map((l) => l.trim())
        .filter(Boolean)) {
        const at = specSplit(line);
        if (at > 0 && line.slice(at + 1).trim())
          specs.push({ label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() });
        else say(`specification “${line}” left out: write it as “Label: Value”.`);
      }
      item.product.specifications = specs;
    }
    if (cells.optionLabel || cells.optionValues) {
      const label = cells.optionLabel || item.product.options?.label;
      const values = cells.optionValues ? list(cells.optionValues) : item.product.options?.values;
      const unique = [...new Map((values ?? []).map((v) => [v.toLowerCase(), v])).values()];
      if (label && unique.length) item.product.options = { label, values: unique };
      else say("pack options need both a name and at least one value; left unchanged.");
    }
    if (cells.formulatedWith)
      pendingLinks.push({ slug: base.slug, row: rowNo, names: list(cells.formulatedWith) });

    working.set(base.slug, item);
    slugByName.set(nameKey(item.product.name), base.slug);
    const seen = touched.get(base.slug);
    touched.set(base.slug, {
      action: seen?.action ?? (existing && model.products.has(base.slug) ? "update" : "add"),
      rows: [...(seen?.rows ?? []), rowNo],
    });
  }

  // "Formulated with" may name ingredients added further down the same file.
  for (const link of pendingLinks) {
    const item = working.get(link.slug)!;
    const slugs: string[] = [];
    for (const name of link.names) {
      const slug = working.has(name.toLowerCase())
        ? name.toLowerCase()
        : slugByName.get(nameKey(name));
      if (slug && slug !== link.slug) {
        if (!slugs.includes(slug)) slugs.push(slug);
      } else
        problems.push(
          `Row ${link.row}: “formulated with” ingredient “${name}” is not in the catalogue; left out.`,
        );
    }
    working.set(link.slug, { ...item, product: { ...item.product, formulatedWith: slugs } });
  }

  const changes: SheetChange[] = [];
  let unchanged = 0;
  for (const [slug, t] of touched) {
    const item = normaliseModelProduct(working.get(slug)!);
    const before = model.products.get(slug);
    const fields = before ? changedProductFields(before, item) : [];
    if (before && fields.length === 0) {
      unchanged++;
      continue;
    }
    changes.push({
      slug,
      action: t.action,
      name: item.product.name,
      category: item.category,
      fields,
      item,
    });
  }
  return { sheet: found.sheet, dataRows, columns, ignoredColumns, changes, unchanged, problems };
}
