import { slugify } from "../../../scripts/lib/ingredient-master.mjs";
import { CatalogValidationError, createCatalog, type CatalogSource } from "./catalog";
import { contentProblems } from "./content-rules";
import {
  aliasesFileSchema,
  categoriesFileSchema,
  productFileSchema,
  productSchema,
  removedFileSchema,
  segmentSchema,
  type Industry,
  type ProductData,
  type RemovedFile,
  type SegmentData,
} from "./schema";

/**
 * The editable form of the website catalogue, used by the CRM's catalogue editor. It holds what
 * the JSON files in content/catalog hold, keyed for editing: categories in display order, and each
 * ingredient with its category and its two kinds of alternative names.
 */
export interface ModelProduct {
  category: string;
  /** The product as stored in its category file, without `aka` (public names live in `publicNames`). */
  product: ProductData;
  /** "Also known as" on the website. */
  publicNames: string[];
  /** Names that only help the CRM recognise the ingredient. */
  crmNames: string[];
}

export interface CatalogModel {
  segments: SegmentData[];
  industries: Industry[];
  /** By slug, in file order. */
  products: Map<string, ModelProduct>;
  /** Removed ingredients and categories, whose old web addresses redirect. */
  removed: RemovedFile;
}

const dedupe = (names: string[]) => {
  const seen = new Set<string>();
  return names
    .map((n) => n.trim())
    .filter((n) => {
      const key = n.toLowerCase();
      if (!n || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

/** Puts a product in its stored shape (defaults filled, keys in schema order, no `aka`). */
export function normaliseProduct(product: unknown): ProductData {
  const parsed = productSchema.parse(product);
  delete parsed.aka;
  return parsed;
}

export function normaliseModelProduct(item: ModelProduct): ModelProduct {
  return {
    category: item.category,
    product: normaliseProduct(item.product),
    publicNames: dedupe(item.publicNames),
    crmNames: dedupe(item.crmNames),
  };
}

export const normaliseSegment = (segment: unknown): SegmentData => segmentSchema.parse(segment);

/** Reads the published files (assumed valid: the build checks them) into the editable model. */
export function modelFromSource(source: CatalogSource): CatalogModel {
  const categories = categoriesFileSchema.parse(source.categories);
  const aliases = aliasesFileSchema.parse(source.aliases ?? {});
  const products = new Map<string, ModelProduct>();
  for (const { data } of source.productFiles) {
    const file = productFileSchema.parse(data);
    for (const product of file.products) {
      products.set(product.slug, {
        category: file.category,
        product: normaliseProduct(product),
        publicNames: dedupe([...(product.aka ?? []), ...(aliases[product.slug]?.public ?? [])]),
        crmNames: dedupe(aliases[product.slug]?.crm ?? []),
      });
    }
  }
  return {
    segments: categories.segments,
    industries: categories.industries,
    products,
    removed: removedFileSchema.parse(source.removed ?? { products: {}, categories: [] }),
  };
}

export const cloneModel = (model: CatalogModel): CatalogModel => ({
  segments: model.segments.map((s) => ({ ...s })),
  industries: model.industries.map((i) => ({ ...i })),
  products: new Map(model.products),
  removed: { products: { ...model.removed.products }, categories: [...model.removed.categories] },
});

/** File contents for a model, keyed by path under content/catalog. */
export function catalogueFiles(model: CatalogModel): Record<string, string> {
  const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
  const files: Record<string, string> = {
    "categories.json": json({ segments: model.segments, industries: model.industries }),
  };
  const aliases: Record<string, { public?: string[]; crm?: string[] }> = {};
  for (const segment of model.segments) {
    const products = [...model.products.values()].filter((p) => p.category === segment.id);
    files[`products/${segment.id}.json`] = json({
      category: segment.id,
      products: products.map((p) => p.product),
    });
  }
  for (const [slug, p] of [...model.products].sort(([a], [b]) => a.localeCompare(b))) {
    if (p.publicNames.length === 0 && p.crmNames.length === 0) continue;
    aliases[slug] = {
      ...(p.publicNames.length ? { public: p.publicNames } : {}),
      ...(p.crmNames.length ? { crm: p.crmNames } : {}),
    };
  }
  files["aliases.json"] = json(aliases);
  files["removed.json"] = json(model.removed);
  files["index.ts"] = catalogueIndexTs(model.segments.map((s) => s.id));
  return files;
}

const identifier = (id: string) => id.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const importName = (id: string) => (/^[a-z]/.test(id) ? identifier(id) : `c${identifier(id)}`);

/** content/catalog/index.ts for a set of categories (written on every publish). */
export function catalogueIndexTs(categoryIds: string[]): string {
  const imports = [...categoryIds]
    .sort()
    .map((id) => `import ${importName(id)} from "./products/${id}.json";`);
  const files = categoryIds.map((id) => `    { file: "${id}.json", data: ${importName(id)} },`);
  return `import type { CatalogSource } from "@/lib/catalog/catalog";
import aliases from "./aliases.json";
import categories from "./categories.json";
${imports.join("\n")}
import removed from "./removed.json";

/**
 * Registry of catalog data files, one product file per category. The catalogue is edited in the CRM
 * (Website catalogue), which writes these files and this registry when it publishes. A test fails
 * if a file in \`products/\` is not registered here.
 *
 * Alternative names live in aliases.json: "public" names show as "Also known as"; "crm" names only
 * help the CRM recognise ingredients. removed.json lists removed ingredients and categories, whose
 * old addresses redirect.
 *
 * Files are bundled through static imports so they are always included in serverless builds.
 */
export const catalogSource: CatalogSource = {
  categories,
  aliases,
  removed,
  productFiles: [
${files.join("\n")}
  ],
};
`;
}

/** The same model as raw sources, so the website's own validation can check it. */
export function sourceFromModel(model: CatalogModel): CatalogSource {
  const files = catalogueFiles(model);
  return {
    categories: JSON.parse(files["categories.json"]!),
    aliases: JSON.parse(files["aliases.json"]!),
    removed: model.removed,
    productFiles: model.segments.map((s) => ({
      file: `${s.id}.json`,
      data: JSON.parse(files[`products/${s.id}.json`]!),
    })),
  };
}

/** Problems that would stop the website from building, in plain words; empty when it is fine. */
export function checkModel(model: CatalogModel): string[] {
  const problems: string[] = [];
  for (const [slug, p] of model.products) {
    if (!model.segments.some((s) => s.id === p.category))
      problems.push(`“${p.product.name}” is in a category that no longer exists.`);
    if (p.product.slug !== slug) problems.push(`“${p.product.name}” has a mismatched address.`);
  }
  try {
    createCatalog(sourceFromModel(model));
  } catch (error) {
    if (!(error instanceof CatalogValidationError)) throw error;
    problems.push(...error.problems.map((p) => friendlyProblem(p, model)));
  }
  problems.push(...contentProblems(model.segments, [...model.products.values()]));
  return [...new Set(problems)];
}

/** Rewrites the website validator's file-based messages in terms of ingredient names. */
function friendlyProblem(problem: string, model: CatalogModel) {
  const name = (slug: string) => model.products.get(slug)?.product.name ?? slug;
  return problem
    .replace(/^[\w.-]+\.json: product "([^"]+)"/, (_, slug: string) => `“${name(slug)}”`)
    .replace(/formulated with unknown product "([^"]+)"/, (_, slug: string) =>
      slug ? `is “formulated with” an ingredient that is not in the catalogue (${slug})` : "",
    );
}

/** A web address for a new ingredient or category name, not clashing with `taken`. */
export function uniqueSlug(name: string, taken: (slug: string) => boolean): string {
  const base = slugify(name).slice(0, 80).replace(/-+$/, "") || "item";
  if (!taken(base)) return base;
  for (let n = 2; ; n++) if (!taken(`${base}-${n}`)) return `${base}-${n}`;
}

/** Records ingredients and categories that existed in `published` but not in `next`. */
export function withRemovals(published: CatalogModel, next: CatalogModel): RemovedFile {
  const products = { ...next.removed.products };
  const categories = new Set(next.removed.categories);
  for (const [slug, p] of published.products)
    if (!next.products.has(slug)) products[slug] = p.category;
  for (const slug of Object.keys(products)) if (next.products.has(slug)) delete products[slug];
  const live = new Set(next.segments.map((s) => s.id));
  for (const s of published.segments) if (!live.has(s.id)) categories.add(s.id);
  return {
    products: Object.fromEntries(Object.entries(products).sort(([a], [b]) => a.localeCompare(b))),
    categories: [...categories].filter((id) => !live.has(id)).sort(),
  };
}

const PRODUCT_FIELDS: [keyof ProductData | "publicNames" | "crmNames" | "category", string][] = [
  ["name", "name"],
  ["category", "category"],
  ["inci", "INCI"],
  ["cas", "CAS"],
  ["form", "form"],
  ["publicNames", "also known as"],
  ["crmNames", "CRM names"],
  ["options", "pack options"],
  ["industries", "industries"],
  ["uses", "uses"],
  ["specifications", "specifications"],
  ["formulatedWith", "formulated with"],
  ["alsoUsedWith", "also used with"],
];

/** Labels of the fields that differ between two versions of an ingredient. */
export function changedProductFields(before: ModelProduct, after: ModelProduct): string[] {
  const value = (p: ModelProduct, key: (typeof PRODUCT_FIELDS)[number][0]) =>
    JSON.stringify(
      key === "category" || key === "publicNames" || key === "crmNames"
        ? p[key]
        : p.product[key as keyof ProductData],
    ) ?? "";
  return PRODUCT_FIELDS.filter(([key]) => value(before, key) !== value(after, key)).map(
    ([, label]) => label,
  );
}

export const sameProduct = (a: ModelProduct, b: ModelProduct) =>
  JSON.stringify(normaliseModelProduct(a)) === JSON.stringify(normaliseModelProduct(b));
export const sameSegment = (a: SegmentData, b: SegmentData) =>
  JSON.stringify(normaliseSegment(a)) === JSON.stringify(normaliseSegment(b));
