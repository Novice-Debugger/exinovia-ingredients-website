import { describe, expect, it } from "vitest";
import { CatalogValidationError, createCatalog, type CatalogSource } from "./catalog";

const base = (): CatalogSource => ({
  attributes: { botanicalName: { label: "Botanical name", format: "italic" } },
  categories: {
    groups: [{ id: "naturals", name: "Naturals" }],
    categories: [
      {
        slug: "oils",
        name: "Oils",
        group: "naturals",
        icon: "droplet",
        summary: "Oils.",
        description: "All the oils.",
        listingAttributes: ["botanicalName"],
      },
    ],
  },
  productFiles: [
    {
      file: "oils.json",
      data: {
        category: "oils",
        products: [
          { slug: "rose-oil", name: "Rose Oil", attributes: { botanicalName: "Rosa damascena" } },
          {
            slug: "almond-oil",
            name: "Almond Oil",
            options: { label: "Grade", values: ["BP", "Food"] },
          },
          { slug: "neem-oil", name: "Neem Oil" },
        ],
      },
    },
  ],
});

function problemsOf(source: CatalogSource): string[] {
  try {
    createCatalog(source);
    return [];
  } catch (error) {
    if (error instanceof CatalogValidationError) return error.problems;
    throw error;
  }
}

describe("createCatalog", () => {
  it("builds an indexed catalog with products sorted by name", () => {
    const catalog = createCatalog(base());
    expect(catalog.products.map((p) => p.slug)).toEqual(["almond-oil", "neem-oil", "rose-oil"]);
    expect(catalog.getProduct("rose-oil")?.category).toBe("oils");
    expect(catalog.getCategory("oils")?.productCount).toBe(3);
    expect(catalog.getProductsInCategory("oils")).toHaveLength(3);
    expect(catalog.getCategoriesInGroup("naturals").map((c) => c.slug)).toEqual(["oils"]);
  });

  it("returns neighbouring products as related, excluding the product itself", () => {
    const catalog = createCatalog(base());
    const related = catalog.getRelatedProducts(catalog.getProduct("neem-oil")!, 5);
    expect(related.map((p) => p.slug)).toEqual(["rose-oil", "almond-oil"]);
  });

  it("reports duplicate product slugs across files", () => {
    const source = base();
    (source.categories as { categories: { slug: string }[] }).categories.push({
      ...(source.categories as { categories: object[] }).categories[0],
      slug: "more-oils",
    } as { slug: string });
    source.productFiles.push({
      file: "more.json",
      data: { category: "more-oils", products: [{ slug: "rose-oil", name: "Rose Oil 2" }] },
    });
    expect(problemsOf(source).join("\n")).toMatch(/rose-oil.*duplicates/);
  });

  it("reports unknown categories, groups and attributes", () => {
    const source = base();
    source.productFiles.push({ file: "x.json", data: { category: "nope", products: [] } });
    const data = source.productFiles[0]!.data as { products: { attributes?: object }[] };
    data.products[0]!.attributes = { inciName: "x" };
    (source.categories as { categories: { group: string }[] }).categories[0]!.group = "missing";

    const problems = problemsOf(source).join("\n");
    expect(problems).toMatch(/unknown category "nope"/);
    expect(problems).toMatch(/unknown attribute "inciName"/);
    expect(problems).toMatch(/unknown group "missing"/);
  });

  it("rejects unexpected fields and malformed slugs", () => {
    const source = base();
    const data = source.productFiles[0]!.data as { products: Record<string, unknown>[] };
    data.products[0]!.colour = "red";
    data.products[1]!.slug = "Almond Oil";
    const problems = problemsOf(source).join("\n");
    expect(problems).toMatch(/colour/);
    expect(problems).toMatch(/kebab-case/);
  });

  it("reports duplicate option values", () => {
    const source = base();
    const data = source.productFiles[0]!.data as { products: { options?: object }[] };
    data.products[1]!.options = { label: "Grade", values: ["BP", "bp"] };
    expect(problemsOf(source).join("\n")).toMatch(/duplicate option values/);
  });
});
