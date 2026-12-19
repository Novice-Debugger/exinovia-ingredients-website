import type { z } from "zod";
import {
  categoriesFileSchema,
  productFileSchema,
  type Industry,
  type ProductData,
  type SegmentData,
} from "./schema";

/** A catalogue category: the level customers browse ("Herbal extracts", "Vitamins", …). */
export interface Segment extends SegmentData {
  productCount: number;
}

export interface Product extends ProductData {
  /** Id of the segment the product is listed in (the file it lives in). */
  category: string;
}

export interface Catalog {
  readonly segments: readonly Segment[];
  readonly industries: readonly Industry[];
  /** All products, sorted by name. */
  readonly products: readonly Product[];
  getSegment(id: string): Segment | undefined;
  getSegmentOf(product: Product): Segment;
  getProduct(slug: string): Product | undefined;
  /** Products in a segment, sorted by name. */
  getProductsInSegment(segmentId: string): Product[];
}

/** Raw, unvalidated catalogue input: the parsed JSON files. */
export interface CatalogSource {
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

export const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true });

/**
 * Validates the raw catalogue files and builds an indexed, read-only catalogue.
 * Collects every problem before throwing so one run reports all data mistakes.
 */
export function createCatalog(source: CatalogSource): Catalog {
  const problems: string[] = [];

  const categoriesResult = categoriesFileSchema.safeParse(source.categories);
  if (!categoriesResult.success)
    problems.push(...formatZodIssues("categories.json", categoriesResult.error));
  const segmentData = categoriesResult.success ? categoriesResult.data.segments : [];
  const industries = categoriesResult.success ? categoriesResult.data.industries : [];

  const segmentIds = new Set<string>();
  for (const { id } of segmentData) {
    if (segmentIds.has(id)) problems.push(`categories.json: segment "${id}" is defined twice`);
    segmentIds.add(id);
  }
  const industryIds = new Set(industries.map((industry) => industry.id));

  const products: Product[] = [];
  const productFiles = new Map<string, string>();
  const filesBySegment = new Map<string, string>();

  for (const { file, data } of source.productFiles) {
    const result = productFileSchema.safeParse(data);
    if (!result.success) {
      problems.push(...formatZodIssues(file, result.error));
      continue;
    }
    const { category, products: fileProducts } = result.data;
    if (!segmentIds.has(category)) problems.push(`${file}: unknown category "${category}"`);
    const previousFile = filesBySegment.get(category);
    if (previousFile) {
      problems.push(`${file}: category "${category}" is already defined in ${previousFile}`);
    }
    filesBySegment.set(category, file);

    for (const product of fileProducts) {
      const where = `${file}: product "${product.slug}"`;
      const duplicateIn = productFiles.get(product.slug);
      if (duplicateIn) problems.push(`${where} duplicates a slug already used in ${duplicateIn}`);
      productFiles.set(product.slug, file);

      for (const id of product.industries) {
        if (!industryIds.has(id)) problems.push(`${where} uses unknown industry "${id}"`);
      }
      const values = product.options?.values ?? [];
      if (new Set(values.map((v) => v.toLowerCase())).size !== values.length) {
        problems.push(`${where} has duplicate option values`);
      }
      products.push({ ...product, category });
    }
  }

  for (const product of products) {
    for (const slug of product.formulatedWith) {
      if (slug === product.slug || !productFiles.has(slug)) {
        problems.push(
          `${productFiles.get(product.slug)}: product "${product.slug}" is formulated with unknown product "${slug}"`,
        );
      }
    }
  }

  if (problems.length > 0) throw new CatalogValidationError(problems);

  products.sort(byName);

  const productsBySegment = new Map<string, Product[]>(segmentData.map(({ id }) => [id, []]));
  for (const product of products) productsBySegment.get(product.category)?.push(product);

  const segments: Segment[] = segmentData.map((segment) => ({
    ...segment,
    productCount: productsBySegment.get(segment.id)?.length ?? 0,
  }));
  const segmentById = new Map(segments.map((s) => [s.id, s]));
  const productBySlug = new Map(products.map((p) => [p.slug, p]));

  return {
    segments,
    industries,
    products,
    getSegment: (id) => segmentById.get(id),
    // Validation guarantees that every product's category exists.
    getSegmentOf: (product) => segmentById.get(product.category)!,
    getProduct: (slug) => productBySlug.get(slug),
    getProductsInSegment: (segmentId) => productsBySegment.get(segmentId) ?? [],
  };
}
