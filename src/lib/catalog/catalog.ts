import { z } from "zod";
import {
  attributeDefinitionsSchema,
  categoriesFileSchema,
  productFileSchema,
  type AttributeDefinitions,
  type CategoryData,
  type ProductData,
  type SegmentData,
} from "./schema";

/** A portfolio segment: the level customers browse ("Herbal Extracts", "Vitamins", …). */
export interface Segment extends SegmentData {
  /** Number of product groups in the segment. */
  categoryCount: number;
  /** Distinct products listed in any of the segment's product groups. */
  productCount: number;
}

/** A product group: organises the product files and adds search keywords; never shown as a page. */
export interface Category extends CategoryData {
  /** Products in the group, including cross-listed ones. */
  productCount: number;
}

export interface Product extends ProductData {
  /** Slug of the product's primary group (the file it lives in). */
  category: string;
}

/** An attribute that may be shown publicly, resolved to its label and display format. */
export interface PublicAttribute {
  key: string;
  label: string;
  value: string;
  italic: boolean;
  group: "identity" | "characteristics";
}

export interface Catalog {
  readonly segments: readonly Segment[];
  readonly categories: readonly Category[];
  /** All products, sorted by name. */
  readonly products: readonly Product[];
  readonly attributeDefinitions: AttributeDefinitions;
  getSegment(id: string): Segment | undefined;
  /** The segment of the product's primary group. */
  getSegmentOf(product: Product): Segment | undefined;
  getCategoriesInSegment(segmentId: string): Category[];
  getCategory(slug: string): Category | undefined;
  getProduct(slug: string): Product | undefined;
  /** Products in a group, including those cross-listed via `alsoListedIn`, sorted by name. */
  getProductsInCategory(categorySlug: string): Product[];
  /** Distinct products in any of the segment's groups (including cross-listed), sorted by name. */
  getProductsInSegment(segmentId: string): Product[];
  /** Neighbours from the same group first, then from the rest of the segment. Never equivalents. */
  getRelatedProducts(product: Product, limit: number): Product[];
  /** Attributes that are safe to display, search and publish (internal ones are excluded). */
  getPublicAttributes(product: Product): PublicAttribute[];
}

/** Raw, unvalidated catalogue input: the parsed JSON files. */
export interface CatalogSource {
  attributes: unknown;
  categories: unknown;
  productFiles: { file: string; data: unknown }[];
}

export class CatalogValidationError extends Error {
  constructor(public readonly problems: string[]) {
    super(`Catalogue data is invalid:\n  - ${problems.join("\n  - ")}`);
    this.name = "CatalogValidationError";
  }
}

function formatZodIssues(file: string, error: z.ZodError): string[] {
  return error.issues.map(
    (issue) => `${file}: ${issue.path.join(".") || "(root)"}: ${issue.message}`,
  );
}

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true });

/**
 * Validates the raw catalogue files and builds an indexed, read-only catalogue.
 * Collects every problem before throwing so one run reports all data mistakes.
 */
export function createCatalog(source: CatalogSource): Catalog {
  const problems: string[] = [];

  const attributesResult = attributeDefinitionsSchema.safeParse(source.attributes);
  if (!attributesResult.success)
    problems.push(...formatZodIssues("attributes.json", attributesResult.error));
  const attributeDefinitions: AttributeDefinitions = attributesResult.success
    ? attributesResult.data
    : {};

  const categoriesResult = categoriesFileSchema.safeParse(source.categories);
  if (!categoriesResult.success)
    problems.push(...formatZodIssues("categories.json", categoriesResult.error));
  const segmentData = categoriesResult.success ? categoriesResult.data.segments : [];
  const categoryData = categoriesResult.success ? categoriesResult.data.categories : [];

  const segmentIds = new Set<string>();
  for (const segment of segmentData) {
    const where = `categories.json: segment "${segment.id}"`;
    if (segmentIds.has(segment.id)) problems.push(`${where} is defined twice`);
    segmentIds.add(segment.id);
    for (const key of segment.listingAttributes) {
      const definition = attributeDefinitions[key];
      if (!definition) problems.push(`${where} lists unknown attribute "${key}"`);
      else if (definition.visibility === "internal") {
        problems.push(`${where} lists internal attribute "${key}" as a public column`);
      }
    }
    for (const key of segment.filterAttributes) {
      const definition = attributeDefinitions[key];
      if (!definition) problems.push(`${where} filters by unknown attribute "${key}"`);
      else if (definition.visibility === "internal") {
        problems.push(`${where} filters by internal attribute "${key}"`);
      }
    }
  }

  const categorySlugs = new Set<string>();
  for (const category of categoryData) {
    const where = `categories.json: category "${category.slug}"`;
    if (categorySlugs.has(category.slug)) problems.push(`${where} is defined twice`);
    categorySlugs.add(category.slug);
    if (!segmentIds.has(category.segment)) {
      problems.push(`${where} uses unknown segment "${category.segment}"`);
    }
  }

  const products: Product[] = [];
  const productSlugs = new Map<string, string>();
  const filesByCategory = new Map<string, string>();

  for (const { file, data } of source.productFiles) {
    const result = productFileSchema.safeParse(data);
    if (!result.success) {
      problems.push(...formatZodIssues(file, result.error));
      continue;
    }
    const { category, products: fileProducts } = result.data;
    if (!categorySlugs.has(category)) problems.push(`${file}: unknown category "${category}"`);
    const previousFile = filesByCategory.get(category);
    if (previousFile) {
      problems.push(`${file}: category "${category}" is already defined in ${previousFile}`);
    }
    filesByCategory.set(category, file);

    for (const product of fileProducts) {
      const where = `${file}: product "${product.slug}"`;
      const duplicateIn = productSlugs.get(product.slug);
      if (duplicateIn) problems.push(`${where} duplicates a slug already used in ${duplicateIn}`);
      productSlugs.set(product.slug, file);

      for (const key of Object.keys(product.attributes ?? {})) {
        if (!(key in attributeDefinitions))
          problems.push(`${where} uses unknown attribute "${key}"`);
      }
      const values = product.options?.values ?? [];
      if (new Set(values.map((v) => v.toLowerCase())).size !== values.length) {
        problems.push(`${where} has duplicate option values`);
      }
      const also = product.alsoListedIn ?? [];
      if (new Set(also).size !== also.length)
        problems.push(`${where} repeats an alsoListedIn category`);
      for (const slug of also) {
        if (slug === category) problems.push(`${where} lists its own category in alsoListedIn`);
        else if (!categorySlugs.has(slug))
          problems.push(`${where} is also listed in unknown category "${slug}"`);
      }
      products.push({ ...product, category });
    }
  }

  if (problems.length > 0) throw new CatalogValidationError(problems);

  products.sort(byName);

  const productsByCategory = new Map<string, Product[]>();
  for (const product of products) {
    for (const slug of [product.category, ...(product.alsoListedIn ?? [])]) {
      const list = productsByCategory.get(slug) ?? [];
      list.push(product);
      productsByCategory.set(slug, list);
    }
  }

  // Categories keep the order of categories.json, grouped in segment order.
  const segmentOrder = new Map(segmentData.map((s, i) => [s.id, i]));
  const categories: Category[] = categoryData
    .map((category, index) => ({ category, index }))
    .sort(
      (a, b) =>
        (segmentOrder.get(a.category.segment) ?? 0) - (segmentOrder.get(b.category.segment) ?? 0) ||
        a.index - b.index,
    )
    .map(({ category }) => ({
      ...category,
      productCount: productsByCategory.get(category.slug)?.length ?? 0,
    }));

  const segments: Segment[] = segmentData.map((segment) => {
    const inSegment = categories.filter((c) => c.segment === segment.id);
    const distinct = new Set(
      inSegment.flatMap((c) => (productsByCategory.get(c.slug) ?? []).map((p) => p.slug)),
    );
    return { ...segment, categoryCount: inSegment.length, productCount: distinct.size };
  });

  const segmentById = new Map(segments.map((s) => [s.id, s]));
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));
  const productBySlug = new Map(products.map((p) => [p.slug, p]));
  const productsBySegment = new Map(
    segments.map((segment) => {
      const seen = new Map<string, Product>();
      for (const category of categories.filter((c) => c.segment === segment.id)) {
        for (const product of productsByCategory.get(category.slug) ?? []) {
          seen.set(product.slug, product);
        }
      }
      return [segment.id, [...seen.values()].sort(byName)];
    }),
  );
  const segmentOf = (product: Product) => {
    const category = categoryBySlug.get(product.category);
    return category ? segmentById.get(category.segment) : undefined;
  };

  return {
    segments,
    categories,
    products,
    attributeDefinitions,
    getSegment: (id) => segmentById.get(id),
    getSegmentOf: segmentOf,
    getCategoriesInSegment: (segmentId) => categories.filter((c) => c.segment === segmentId),
    getCategory: (slug) => categoryBySlug.get(slug),
    getProduct: (slug) => productBySlug.get(slug),
    getProductsInCategory: (slug) => productsByCategory.get(slug) ?? [],
    getProductsInSegment: (segmentId) => productsBySegment.get(segmentId) ?? [],
    getRelatedProducts(product, limit) {
      // Neighbours in alphabetical order give a stable, relevant-enough selection.
      const around = (list: readonly Product[]) => {
        const index = list.findIndex((p) => p.slug === product.slug);
        return [...list.slice(index + 1), ...list.slice(0, Math.max(index, 0))];
      };
      const sameGroup = around(productsByCategory.get(product.category) ?? []);
      const segment = segmentOf(product);
      const sameSegment = segment ? around(productsBySegment.get(segment.id) ?? []) : [];
      const related = new Map<string, Product>();
      for (const candidate of [...sameGroup, ...sameSegment]) {
        if (candidate.slug !== product.slug) related.set(candidate.slug, candidate);
        if (related.size >= limit) break;
      }
      return [...related.values()];
    },
    getPublicAttributes(product) {
      return Object.entries(product.attributes ?? {}).flatMap(([key, value]) => {
        const definition = attributeDefinitions[key];
        if (!definition || definition.visibility === "internal") return [];
        return [
          {
            key,
            value,
            label: definition.label,
            italic: definition.format === "italic",
            group: definition.group,
          },
        ];
      });
    },
  };
}
