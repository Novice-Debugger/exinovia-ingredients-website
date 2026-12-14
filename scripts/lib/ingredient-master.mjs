// Converts the founder's ingredient master workbook into the catalogue's product files.
// The workbook is the single source of truth for which ingredients the website lists.

export const MASTER_SHEET = "Ingredient Master";
export const RESEARCH_SHEET = "Research & Traceability";

/** Workbook category → website segment id (content/catalog/categories.json). */
const SEGMENTS = {
  cosmetic: "cosmetics-personal-care",
  cosmetics: "cosmetics-personal-care",
  "essential oil": "essential-oils",
  "essential oils": "essential-oils",
  "herbal extract": "herbal-extracts",
  "herbal extracts": "herbal-extracts",
  mineral: "minerals",
  minerals: "minerals",
  nutraceutical: "nutraceuticals",
  nutraceuticals: "nutraceuticals",
  vitamin: "vitamins",
  vitamins: "vitamins",
};

export const SEGMENT_IDS = [...new Set(Object.values(SEGMENTS))];

const clean = (value) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
const key = (value) => clean(value).toLowerCase();

/** URL slug for an ingredient name, e.g. "Curcumin – 95% curcuminoids" → "curcumin-95-curcuminoids". */
export function slugify(name) {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Finds the columns named in `wanted` (case-insensitive) in a sheet's header row. */
function columns(sheetName, rows, wanted) {
  const header = (rows[0] ?? []).map(key);
  const found = {};
  const missing = [];
  for (const [name, label] of Object.entries(wanted)) {
    const index = header.indexOf(label.toLowerCase());
    if (index === -1) missing.push(`"${label}"`);
    else found[name] = index;
  }
  if (missing.length) throw new Error(`Sheet "${sheetName}" has no column ${missing.join(", ")}`);
  return found;
}

function sheet(sheets, name) {
  const rows = sheets[name];
  if (!rows) throw new Error(`The workbook has no sheet named "${name}"`);
  return rows;
}

/**
 * @param {Record<string, (string | null)[][]>} sheets output of readXlsx
 * @returns {{
 *   files: Record<string, { category: string; products: { slug: string; name: string; attributes?: { inci: string } }[] }>;
 *   held: string[];
 *   flaggedInci: number;
 * }}
 */
export function convertIngredientMaster(sheets) {
  const master = sheet(sheets, MASTER_SHEET);
  const research = sheet(sheets, RESEARCH_SHEET);
  const m = columns(MASTER_SHEET, master, {
    id: "Sr. No.",
    category: "Category of Ingredient",
    name: "Name of Ingredient",
    inci: "INCI Name of the Ingredient",
  });
  const r = columns(RESEARCH_SHEET, research, {
    id: "Master Sr. No.",
    status: "Verification status",
  });

  // Rows the workbook itself puts on hold (identity or specification unresolved) are not listed.
  const heldIds = new Set(
    research
      .slice(1)
      .filter((row) => key(row[r.status]).startsWith("hold"))
      .map((row) => clean(row[r.id])),
  );

  const problems = [];
  const files = Object.fromEntries(SEGMENT_IDS.map((id) => [id, { category: id, products: [] }]));
  const slugs = new Map();
  const held = [];
  let flaggedInci = 0;

  master.slice(1).forEach((row, index) => {
    const name = clean(row[m.name]);
    if (!name) return;
    const where = `${MASTER_SHEET} row ${index + 2} (${name})`;
    if (heldIds.has(clean(row[m.id]))) {
      held.push(name);
      return;
    }
    const segment = SEGMENTS[key(row[m.category])];
    if (!segment) {
      problems.push(`${where}: unknown category "${clean(row[m.category])}"`);
      return;
    }
    const slug = slugify(name);
    if (!slug) {
      problems.push(`${where}: the name has no letters or digits`);
      return;
    }
    if (slugs.has(slug)) {
      problems.push(`${where}: same web address as "${slugs.get(slug)}"; rename one of them`);
      return;
    }
    slugs.set(slug, name);

    // Bracketed notes such as "[verify]" mark an INCI name that still needs supplier confirmation:
    // it stays off the website until a later workbook drops the note.
    const inci = clean(row[m.inci]);
    const product = { slug, name };
    if (inci && /[[\]]/.test(inci)) flaggedInci += 1;
    else if (inci) product.attributes = { inci };
    files[segment].products.push(product);
  });

  if (problems.length) throw new Error(`The workbook has problems:\n- ${problems.join("\n- ")}`);
  for (const file of Object.values(files)) {
    file.products.sort((a, b) => a.name.localeCompare(b.name, "en"));
  }
  return { files, held, flaggedInci };
}
