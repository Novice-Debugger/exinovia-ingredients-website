import { z } from "zod";
import {
  attributeDefinitionsSchema,
  categoriesFileSchema,
  productFileSchema,
  type AttributeDefinitions,
  type CategoryData,
  type CategoryGroupData,
  type ProductData,
} from "./schema";

export type CategoryGroup = CategoryGroupData;

export interface Category extends CategoryData {
  productCount: number;
}

export interface Product extends ProductData {
  /** Slug of the category the product belongs to. */
  category: string;
}

export interface Catalog {
  readonly groups: readonly CategoryGroup[];
  readonly categories: readonly Category[];
  /** All products, sorted by name. */
  readonly products: readonly Product[];
  readonly attributeDefinitions: AttributeDefinitions;
  getCategory(slug: string): Category | undefined;
  getCategoriesInGroup(groupId: string): Category[];
  getProduct(slug: string): Product | undefined;
  getProductsInCategory(categorySlug: string): Product[];
  getRelatedProducts(product: Product, limit: number): Product[];
}

/** Raw, unvalidated catalog input: the parsed JSON files. */
export interface CatalogSource {
  attributes: unknown;
  categories: unknown;
  productFiles: { file: string; data: unknown }[];
}

export class CatalogValidationError extends Error {
  constructor(public readonly problems: string[]) {
    super(`Catalog data is invalid:\n  - ${problems.join("\n  - ")}`);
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
 * Validates the raw catalog files and builds an indexed, read-only catalog.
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
  const groups = categoriesResult.success ? categoriesResult.data.groups : [];
  const categoryData = categoriesResult.success ? categoriesResult.data.categories : [];

  const groupIds = new Set<string>();
  for (const group of groups) {
    if (groupIds.has(group.id)) problems.push(`categories.json: duplicate group id "${group.id}"`);
    groupIds.add(group.id);
  }

  const categorySlugs = new Set<string>();
  for (const category of categoryData) {
    if (categorySlugs.has(category.slug)) {
      problems.push(`categories.json: duplicate category slug "${category.slug}"`);
    }
    categorySlugs.add(category.slug);
    if (!groupIds.has(category.group)) {
      problems.push(
        `categories.json: category "${category.slug}" uses unknown group "${category.group}"`,
      );
    }
    for (const key of category.listingAttributes) {
      if (!(key in attributeDefinitions)) {
        problems.push(
          `categories.json: category "${category.slug}" lists unknown attribute "${key}"`,
        );
      }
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
    if (previousFile)
      problems.push(`${file}: category "${category}" is already defined in ${previousFile}`);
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
      products.push({ ...product, category });
    }
  }

  if (problems.length > 0) throw new CatalogValidationError(problems);

  products.sort(byName);

  const productsByCategory = new Map<string, Product[]>();
  for (const product of products) {
    const list = productsByCategory.get(product.category) ?? [];
    list.push(product);
    productsByCategory.set(product.category, list);
  }

  // Categories keep the order of categories.json, grouped in group order.
  const groupOrder = new Map(groups.map((g, i) => [g.id, i]));
  const categories: Category[] = categoryData
    .map((category, index) => ({ category, index }))
    .sort(
      (a, b) =>
        (groupOrder.get(a.category.group) ?? 0) - (groupOrder.get(b.category.group) ?? 0) ||
        a.index - b.index,
    )
    .map(({ category }) => ({
      ...category,
      productCount: productsByCategory.get(category.slug)?.length ?? 0,
    }));

  const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));
  const productBySlug = new Map(products.map((p) => [p.slug, p]));

  return {
    groups,
    categories,
    products,
    attributeDefinitions,
    getCategory: (slug) => categoryBySlug.get(slug),
    getCategoriesInGroup: (groupId) => categories.filter((c) => c.group === groupId),
    getProduct: (slug) => productBySlug.get(slug),
    getProductsInCategory: (slug) => productsByCategory.get(slug) ?? [],
    getRelatedProducts(product, limit) {
      const siblings = productsByCategory.get(product.category) ?? [];
      const index = siblings.findIndex((p) => p.slug === product.slug);
      // Neighbours in alphabetical order give a stable, relevant-enough selection.
      const ordered = [...siblings.slice(index + 1), ...siblings.slice(0, Math.max(index, 0))];
      return ordered.slice(0, limit);
    },
  };
}
