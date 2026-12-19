// Converts the founder's ingredient master workbook into the catalogue's product files.
// The workbook is the single source of truth for which ingredients the website lists. Anything in it
// that is unconfirmed, internal or a health claim stays off the website (see the rules below).

export const MASTER_SHEET = "Ingredient Master";

/** Workbook category → website category id (content/catalog/categories.json). */
const CATEGORIES = {
  cosmetic: "cosmetics",
  "essential oils & others": "essential-oils",
  herbal: "herbal-extracts",
  minerals: "minerals",
  nutraceutical: "nutraceuticals",
  vitamin: "vitamins",
};

export const CATEGORY_IDS = [...new Set(Object.values(CATEGORIES))];

/**
 * Entries whose identity or specification the workbook itself disputes or cannot confirm. They are
 * not listed until the workbook is corrected; then remove them here. The last one is a duplicate row.
 */
export const ON_HOLD = new Set([
  "astrofolia oil",
  "fengchong",
  "plant-based skin whitening active",
  "vitamin b12 – spirulina extract",
  "vitamin k2 – spirulina extract",
  "sodium pca – repeated catalogue entry",
]);
const DISPUTED = /specification disputed|before listing/i;

const clean = (value) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
const key = (value) => clean(value).toLowerCase();
const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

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

/** Splits on separators that are not inside brackets. */
export function splitList(text, separators = ",;") {
  const parts = [];
  let depth = 0;
  let part = "";
  for (const ch of clean(text)) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (depth === 0 && separators.includes(ch)) {
      parts.push(part);
      part = "";
    } else part += ch;
  }
  return [...parts, part].map(clean).filter(Boolean);
}

/** Working notes that belong in the workbook, not on the website. */
const INTERNAL_NOTE =
  /confirm|verif|supplier|\bcheck\b|restrict|banned|disputed|unknown|cites|ifra|phototoxic|sensitis|before listing|limits? appl|use.?level limits|use limits|to report|prescription|legality|handle with care|allergen|local rules|local limits|permitted|obtain|\bspecify\b|\brx\b|per label|animal.origin|per formula|not for cosmetics|grade preferred|product protection|only in|max use|releaser|shell liquid|acetogenins|substitute with|as listed|lice care|synthetic/i;

/** Removes bracketed internal notes, keeping bracketed facts such as "(HPLC)" or "(USP)". */
const withoutNotes = (text) =>
  clean(
    text.replace(/\s*\(([^()]*)\)/g, (match, inner) => (INTERNAL_NOTE.test(inner) ? "" : match)),
  );

/** The INCI name, or undefined while it is unconfirmed or describes an undeclared blend. */
export function cleanInci(value) {
  const inci = clean(value).replace(/;\s*nutrient assay required$/i, "");
  if (
    !inci ||
    /confirm|verif|requir|unless|blend|depending|specific|species|isolated|carrier|\bor\b|\[|\]/i.test(
      inci,
    )
  ) {
    return undefined;
  }
  return inci;
}

/** Whether a CAS registry number's check digit is right. */
export function isValidCas(cas) {
  const match = /^(\d{2,7})-(\d{2})-(\d)$/.exec(cas);
  if (!match) return false;
  const digits = [...(match[1] + match[2])].reverse();
  const sum = digits.reduce((total, digit, index) => total + Number(digit) * (index + 1), 0);
  return sum % 10 === Number(match[3]);
}

/** @returns {{ cas?: string; withheld?: "unverified" | "invalid" | "none" }} */
export function cleanCas(value) {
  const text = clean(value);
  const numbers = text.match(/\d{2,7}-\d{2}-\d/g) ?? [];
  if (numbers.length === 0) return { withheld: "none" };
  if (/verify|confirm/i.test(text)) return { withheld: "unverified" };
  if (!numbers.every(isValidCas)) return { withheld: "invalid" };
  return { cas: [...new Set(numbers)].join(" / ") };
}

/**
 * Uses that name a condition or a health benefit. The website makes no health claims, so these are
 * left out; neutral product types (tablets, ointments, cough syrups) stay.
 */
const HEALTH_CLAIM =
  /\bpains?\b|immun|blood.?sugar|weight (management|loss)|\bjoint|\bheart|eye (health|care)|\bliver|\bkidney|prostate|\bsleep|hair.?(loss|growth)|eczema|psoriasis|\bacne|health|\bsupport|memory|\bmood|stress|\bdetox|menopaus|\bpms\b|fatigue|circulation|cognitive|metabol|cholesterol|nausea|\bfever|allerg|haemorrhoid|thyroid|diarrh|inflammat|\bwound|\bheal|\bscar\b|stretch.?mark|cellulit|anti.?itch|fungal|microbial blends|lightening|whitening|\bnerve|\bvein|\bbone|lactation|appetite|carb.?block|energy (supplement|formula)|\bfocus|\bbrain|craving|calming|wellness|digesti|vitality|nitric.?oxide|sports recovery|rehydration|anti.?ageing supplements|\bcorn removers|respiratory|platelet|skin.?tan|rubefac|relief|pre.?natal|infant|tonics\b|treatment|therapeutic|\brash|nappy|diaper|cigarette|circulat|gripe|nasal|enhancer|enhancement|antifungal|rheum|\bvaccine|injectab|\biv\b|\bors\b/i;

/** @returns {{ uses: string[]; omitted: string[] }} */
export function cleanUses(value) {
  const uses = [];
  const omitted = [];
  for (const raw of splitList(value)) {
    const use = withoutNotes(raw);
    if (INTERNAL_NOTE.test(use)) continue;
    if (HEALTH_CLAIM.test(use) && !/water treatment/i.test(use)) omitted.push(use);
    else uses.push(uses.length === 0 ? capitalise(use) : use);
  }
  return { uses, omitted };
}

/** Label for a specification clause, given the words before its value. */
const LABELS = {
  mesh: "Mesh size",
  use: "Typical use level",
  peroxide: "Peroxide value",
  congeals: "Congealing point",
  active: "Active content",
  ffa: "Free fatty acid",
  mw: "Molecular weight",
  water: "Water content",
  microbial: "Microbial count",
};

/** "oleoresin: piperine" → "Piperine (oleoresin)"; "pH" and Greek letters keep their case. */
function specLabel(words) {
  const part = /^(.+?): (.+)$/.exec(words);
  if (part) return `${specLabel(part[2])} (${part[1].toLowerCase()})`;
  return LABELS[words.toLowerCase()] ?? (/^(pH\b|[α-ω])/.test(words) ? words : capitalise(words));
}

/** Index where the value (a number, optionally signed or with ≥, ≤, <, >) starts, or -1. */
function valueStart(clause) {
  let depth = 0;
  for (let i = 0; i < clause.length; i += 1) {
    if (clause[i] === "(") depth += 1;
    if (clause[i] === ")") depth -= 1;
    if (depth === 0 && i > 0 && clause[i - 1] === " ") {
      const rest = clause.slice(i);
      // "1,8-cineole" and "5-HTP" are names, not values.
      if (/^[≥≤<>~±+−-]?\s*\d/.test(rest) && !/^\d[\d,]*-[a-z]{2}/i.test(rest)) return i;
    }
  }
  return -1;
}

function parseClause(clause) {
  const gel = /^viscosity of (.+) per grade$/i.exec(clause);
  if (gel) return { label: "Viscosity", value: `Per grade (${gel[1]})` };
  const start = valueStart(clause);
  if (start > 0) {
    const words = clause.slice(0, start).replace(/[:\s]+$/, "");
    if (/ up to$/i.test(words)) {
      return { label: specLabel(words.slice(0, -6)), value: `Up to ${clause.slice(start)}` };
    }
    if (!/ or$/i.test(words)) return { label: specLabel(words), value: clause.slice(start) };
  }
  if (/^[\d.–]+ million IU\/g$/.test(clause)) return { label: "Potency", value: clause };
  const state =
    /^(.+?) ((?:\([^)]*\) )?(?:per (?:HPLC )?(?:grade|assay|species|chemotype|variant|IP|IOC|bark\/leaf grade)|within limits|tested|absent|passes|by HPLC)(?: .*)?)$/i.exec(
      clause,
    );
  if (state) return { label: specLabel(state[1]), value: capitalise(state[2]) };
  if (/[- ]rich$/i.test(clause)) return { label: "Profile", value: capitalise(clause) };
  if (/soluble/i.test(clause)) return { label: "Solubility", value: capitalise(clause) };
  return { label: "Description", value: capitalise(clause) };
}

/** @returns {{ label: string; value: string }[]} */
export function cleanSpecifications(value) {
  const rows = [];
  splitList(value, ";").forEach((raw, index) => {
    const clause = withoutNotes(raw);
    if (!clause || INTERNAL_NOTE.test(clause)) return;
    const start = valueStart(clause);
    // "White powder or 48% suspension" is still an appearance; "Oleoresin: piperine ≥40%" is not.
    const words = start > 0 ? clause.slice(0, start) : clause;
    const isAppearance =
      start < 0 || (!words.includes(":") && /\b(liquid|powder|suspension)\b/i.test(words));
    const row =
      index === 0 && isAppearance
        ? { label: "Appearance", value: capitalise(clause) }
        : parseClause(clause);
    const same = rows.find((r) => r.label === row.label);
    if (same) same.value = `${same.value}; ${row.value}`;
    else rows.push(row);
  });
  return rows;
}

const FORMS = [
  [/powder/, "Powder"],
  [/granul/, "Granules"],
  [/flake/, "Flakes"],
  [/pellet/, "Pellets"],
  [/crystal|needles/, "Crystals"],
  [/liquid wax/, "Liquid"],
  [/wax/, "Wax"],
  [/liquid|dispersion|suspension|distillate/, "Liquid"],
  [/oleoresin|resin/, "Resin"],
  [/absolute/, "Absolute"],
  [/\boil\b/, "Oil"],
  [/\bgel\b/, "Gel"],
  [/paste/, "Paste"],
  [/cream$/, "Cream"],
  [/lotion/, "Lotion"],
  [/soap base/, "Soap base"],
  [/solid|mass/, "Solid"],
];

/** Physical form read from the appearance, e.g. "White crystalline powder" → "Powder". */
export function formFrom(appearance = "") {
  const forms = appearance
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .split(/\bor\b|\/|,/)
    .flatMap((part) => FORMS.find(([pattern]) => pattern.test(part))?.[1] ?? []);
  const distinct = [...new Set(forms)];
  if (distinct.length === 0 || distinct.length > 2) return undefined;
  return distinct.length === 1
    ? distinct[0]
    : `${distinct[0]} or ${distinct[1].charAt(0).toLowerCase()}${distinct[1].slice(1)}`;
}

/** Everyday names in "used together with" → the catalogue entry they mean. */
export const ALIASES = {
  "aloe vera": "aloe-vera-gel",
  beeswax: "yellow-beeswax",
  "citric acid": "citric-acid-anhydrous-powder",
  panthenol: "d-panthenol-liquid",
  "clove oil": "clove-bud-oil-bp",
  kaolin: "kaolin-clay",
  "castor oil": "castor-oil-usp",
  "orange oil": "sweet-orange-oil",
  amla: "amla-extract-40-50",
  ashwagandha: "ashwagandha-extract",
  "rosehip oil": "rose-hip-seed-oil",
  tulsi: "tulsi-extract-2-5",
  "cocoa butter": "cocoa-butter-unrefined",
  "shea butter": "shea-butter",
  "lemon oil": "lemon-oil-lemon-oil-bp",
  linalool: "linalool-ex-basil",
  keratin: "hydrolysed-keratin",
  licorice: "licorice-extract",
  "liquorice extract": "licorice-extract",
  gymnema: "gymnema-sylvestre-extract-25-75",
  btms: "btms-25",
  "glyceryl stearate": "gms-se-glycerol-monostearate",
  "glycol distearate": "egds-ethylene-glycol-distearate",
  caffeine: "natural-caffeine-98",
  "bitter melon": "bitter-melon-extract-2",
  fenugreek: "fenugreek-extract",
  coq10: "coenzyme-q10-98",
  "coenzyme q10": "coenzyme-q10-98",
  curcumin: "curcumin-95",
  piperine: "piperine-98-powder",
  garcinia: "garcinia-cambogia-extract",
  zeaxanthin: "zeaxanthin-10-powder",
  lycopene: "lycopene-10",
  resveratrol: "resveratrol-98",
  glutathione: "glutathione-97",
  quercetin: "quercetin-90",
  glucosamine: "glucosamine-98",
  sles: "sodium-lauryl-ether-sulphate-sles",
  "sodium lauryl sulfate": "sodium-lauryl-sulphate-liquid",
  "sodium hydroxide": "sodium-hydroxide-flakes-98",
  "sodium cocoyl isethionate": "sodium-cocoyl-isethionate-powder",
  limonene: "limonene-d",
  "activated charcoal": "activated-charcoal-powder-coconut-shell",
  "mineral oil": "light-liquid-paraffin",
  "liquid paraffin": "light-liquid-paraffin",
  "silicone oil": "silicone-oil-350",
  "multani mitti": "fuller-s-earth-multani-mitti",
  "milk thistle": "milk-thistle-extract-80-40-50-silymarin",
  astaxanthin: "astaxanthin-10",
  "beta carotene": "beta-carotene-10-30",
  starch: "maize-corn-starch",
  "corn starch": "maize-corn-starch",
  cornstarch: "maize-corn-starch",
  cmc: "carboxymethyl-cellulose-sodium",
  "peg 400": "polyethylene-glycol-400",
  "polyethylene glycol": "polyethylene-glycol-400",
  "peg 40 hco": "peg-40-hydrogenated-castor-oil",
  "karanja oil": "karanj-oil",
  "borage oil": "borage-seed-oil-gla-20",
  turpentine: "turpentine-oil",
  haritaki: "haritaki-extract-30-tannins",
  baheda: "baheda-extract-30-tannins",
  tribulus: "tribulus-terrestris-extract-50-saponins",
  "grape seed extract": "grape-seed-extract-95",
  giloy: "giloy-extract-5",
  "baking soda": "sodium-bicarbonate",
  guarana: "guarana-extract-22",
  moringa: "moringa-extract",
  "carnauba wax": "white-carnauba-wax",
  "guar hptc": "guar-hydroxypropyltrimonium-chloride",
  "pvp k 30": "polyvinylpyrrolidone-k-30",
  "polysorbate 20": "tween-20",
  "polysorbate 60": "tween-60",
  "polysorbate 80": "tween-80",
  "spikenard oil": "spikenard-oil-jatamansi",
  "tolu balsam": "tolu-balsam-oil",
  "peru balsam": "peru-balsam-oil",
  shilajit: "shilajit-extract",
  trikatu: "trikatu-extract",
  "green coffee": "green-coffee-bean-extract",
  "green coffee extract": "green-coffee-bean-extract",
  "green tea": "green-tea-extract-45-70-95-polyphenols",
  "green tea extract": "green-tea-extract-45-70-95-polyphenols",
  chondroitin: "chondroitin-sulphate-90-sodium",
  ginseng: "ginseng-extract-30",
  ginger: "ginger-extract",
  petrolatum: "white-petroleum-jelly",
  talc: "extra-fine-talc-powder",
  "vitamin e": "natural-vitamin-e-oil",
  "vitamin c": "ascorbic-acid-vitamin-c",
  "vitamin a": "vitamin-a-oil-retinyl-palmitate",
  niacinamide: "niacinamide-vitamin-b3",
  "hyaluronic acid": "hyaluronic-acid-non-animal",
  "fennel oil": "fennel-oil-sweet",
  glycerin: "glycerine",
  "olive oil": "olive-oil-bp-usp",
  "coconut oil": "coconut-oil",
  "almond oil": "sweet-almond-oil",
  "cinnamon oil": "cinnamon-bark-oil",
  "peppermint oil": "peppermint-oil",
  "chamomile oil": "roman-chamomile-oil",
  "calcium carbonate": "calcium-carbonate-light",
  "magnesium oxide": "magnesium-oxide-light",
  "titanium dioxide": "titanium-dioxide-rutile",
  bentonite: "bentonite-clay-powder",
  "silicon dioxide": "silicon-dioxide",
  "epsom salt": "epsom-salt",
  "sodium cocoyl glutamate": "sodium-cocoyl-glutamate",
  carrageenan: "gum-carrageenan",
};

const nameKey = (text) =>
  key(text)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/sulph/g, "sulf")
    .replace(/[^a-z0-9%]+/g, " ")
    .trim();

/** Looks a common name up in the listed ingredients: exact name, alias, unbracketed name, INCI. */
function createNameLookup(products) {
  const bySlug = new Set(products.map((p) => p.slug));
  const maps = [new Map(), new Map(), new Map()];
  const add = (map, text, slug) => {
    const k = nameKey(text ?? "");
    if (!k) return;
    map.set(k, map.has(k) && map.get(k) !== slug ? null : slug);
  };
  for (const p of products) {
    add(maps[0], p.name, p.slug);
    add(maps[1], p.name.replace(/\s*\(.*?\)/g, ""), p.slug);
    // "Zinc – Guava Leaf Extract" is not what a formulator means by plain "zinc".
    if (!/ – .*extract$/i.test(p.name)) add(maps[1], p.name.split(" – ")[0], p.slug);
    add(maps[2], p.inci, p.slug);
  }
  return (text) => {
    const alias = ALIASES[nameKey(text)];
    if (alias) return bySlug.has(alias) ? alias : undefined;
    for (const map of maps) {
      const slug = map.get(nameKey(text));
      if (slug) return slug;
    }
    return undefined;
  };
}

const NOT_PAIRS = /^to confirm$|\(rx\)|tretinoin|hydrocortisone|codeine/i;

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

/**
 * @param {Record<string, (string | null)[][]>} sheets output of readXlsx
 */
export function convertIngredientMaster(sheets) {
  const master = sheets[MASTER_SHEET];
  if (!master) throw new Error(`The workbook has no sheet named "${MASTER_SHEET}"`);
  const col = columns(MASTER_SHEET, master, {
    category: "Category",
    name: "Name",
    inci: "INCI Name",
    cas: "CAS Number",
    industries: "Industries Used In",
    uses: "Used For (Top Products)",
    pairs: "Generally Used Together With",
    specification: "Generic Specification",
  });

  const problems = [];
  const files = Object.fromEntries(CATEGORY_IDS.map((id) => [id, { category: id, products: [] }]));
  const slugs = new Map();
  const report = {
    held: [],
    withoutInci: [],
    casUnverified: [],
    casInvalid: [],
    omittedUses: [],
    unmatchedPairs: new Map(),
  };
  const pairText = new Map();

  master.slice(1).forEach((row, index) => {
    const name = clean(row[col.name]);
    if (!name) return;
    const where = `${MASTER_SHEET} row ${index + 2} (${name})`;
    if (ON_HOLD.has(key(name)) || DISPUTED.test(clean(row[col.specification]))) {
      report.held.push(name);
      return;
    }
    const category = CATEGORIES[key(row[col.category])];
    if (!category) {
      problems.push(`${where}: unknown category "${clean(row[col.category])}"`);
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

    const inci = cleanInci(row[col.inci]);
    const { cas, withheld } = cleanCas(row[col.cas]);
    const { uses, omitted } = cleanUses(row[col.uses]);
    const specifications = cleanSpecifications(row[col.specification]);
    const form = formFrom(specifications.find((s) => s.label === "Appearance")?.value);
    if (!inci) report.withoutInci.push(name);
    if (withheld === "unverified") report.casUnverified.push(name);
    if (withheld === "invalid") report.casInvalid.push(`${name} (${clean(row[col.cas])})`);
    if (omitted.length) report.omittedUses.push(`${name}: ${omitted.join(", ")}`);

    pairText.set(
      slug,
      splitList(row[col.pairs]).filter((text) => !NOT_PAIRS.test(text)),
    );
    files[category].products.push({
      slug,
      name,
      ...(inci && { inci }),
      ...(cas && { cas }),
      ...(form && { form }),
      industries: splitList(row[col.industries]).map(slugify),
      uses,
      specifications,
    });
  });

  if (problems.length) throw new Error(`The workbook has problems:\n- ${problems.join("\n- ")}`);

  const all = Object.values(files).flatMap((file) => file.products);
  const find = createNameLookup(all);
  for (const product of all) {
    const related = new Set();
    const others = [];
    for (const text of pairText.get(product.slug)) {
      const slug = find(text);
      if (slug && slugs.has(slug)) {
        if (slug !== product.slug) related.add(slug);
      } else {
        others.push(text);
        report.unmatchedPairs.set(key(text), (report.unmatchedPairs.get(key(text)) ?? 0) + 1);
      }
    }
    product.formulatedWith = [...related];
    product.alsoUsedWith = others.map((text) =>
      /^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text,
    );
  }
  for (const file of Object.values(files)) {
    file.products.sort((a, b) => a.name.localeCompare(b.name, "en"));
  }
  return { files, report };
}
