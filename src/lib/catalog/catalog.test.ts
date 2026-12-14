import { describe, expect, it } from "vitest";
import { CatalogValidationError, createCatalog, type CatalogSource } from "./catalog";

const base = (): CatalogSource => ({
  attributes: {
    botanicalName: { label: "Botanical name", format: "italic" },
    activity: { label: "Traditional use", visibility: "internal" },
  },
  categories: {
    segments: [
      {
        id: "naturals",
        name: "Naturals",
        headline: "h",
        icon: "leaf",
        accent: "#123456",
        summary: "s",
        description: "d",
      },
      {
        id: "vitamins",
        name: "Vitamins",
        headline: "h",
        icon: "atom",
        accent: "#123456",
        summary: "s",
        description: "d",
      },
    ],
    categories: [
      {
        slug: "oils",
        name: "Oils",
        segment: "naturals",
        icon: "droplet",
        summary: "Oils.",
        description: "All the oils.",
        listingAttributes: ["botanicalName"],
      },
      {
        slug: "vitamins",
        name: "Vitamins",
        segment: "vitamins",
        icon: "atom",
        summary: "s",
        description: "d",
      },
    ],
  },
  productFiles: [
    {
      file: "oils.json",
      data: {
        category: "oils",
        products: [
          {
            slug: "rose-oil",
            name: "Rose Oil",
            attributes: { botanicalName: "Rosa damascena", activity: "Cures everything" },
          },
          {
            slug: "almond-oil",
            name: "Almond Oil",
            options: { label: "Grade", values: ["BP", "Food"] },
          },
          { slug: "neem-oil", name: "Neem Oil" },
        ],
      },
    },
    {
      file: "vitamins.json",
      data: {
        category: "vitamins",
        products: [{ slug: "vitamin-e-oil", name: "Vitamin E Oil", alsoListedIn: ["oils"] }],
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

const data = (source: CatalogSource, index = 0) =>
  source.productFiles[index]!.data as { products: Record<string, unknown>[] };
const categoriesOf = (source: CatalogSource) =>
  source.categories as {
    segments: Record<string, unknown>[];
    categories: Record<string, unknown>[];
  };

describe("createCatalog", () => {
  it("builds an indexed catalogue with products sorted by name", () => {
    const catalog = createCatalog(base());
    expect(catalog.products.map((p) => p.slug)).toEqual([
      "almond-oil",
      "neem-oil",
      "rose-oil",
      "vitamin-e-oil",
    ]);
    expect(catalog.getProduct("rose-oil")?.category).toBe("oils");
    expect(catalog.getCategoriesInSegment("naturals").map((c) => c.slug)).toEqual(["oils"]);
  });

  it("includes cross-listed products in category listings and counts", () => {
    const catalog = createCatalog(base());
    expect(catalog.getProductsInCategory("oils").map((p) => p.slug)).toEqual([
      "almond-oil",
      "neem-oil",
      "rose-oil",
      "vitamin-e-oil",
    ]);
    expect(catalog.getCategory("oils")?.productCount).toBe(4);
    expect(catalog.getProduct("vitamin-e-oil")?.category).toBe("vitamins");
  });

  it("counts distinct products per segment", () => {
    const catalog = createCatalog(base());
    expect(catalog.getSegment("naturals")).toMatchObject({ categoryCount: 1, productCount: 4 });
    expect(catalog.getSegment("vitamins")).toMatchObject({ categoryCount: 1, productCount: 1 });
  });

  it("never exposes internal attributes", () => {
    const catalog = createCatalog(base());
    const attributes = catalog.getPublicAttributes(catalog.getProduct("rose-oil")!);
    expect(attributes).toEqual([
      { key: "botanicalName", label: "Botanical name", value: "Rosa damascena", italic: true },
    ]);
  });

  it("rejects internal attributes as public listing columns", () => {
    const source = base();
    categoriesOf(source).categories[0]!.listingAttributes = ["activity"];
    expect(problemsOf(source).join("\n")).toMatch(/internal attribute "activity"/);
  });

  it("returns neighbouring products as related, excluding the product itself", () => {
    const catalog = createCatalog(base());
    const related = catalog.getRelatedProducts(catalog.getProduct("neem-oil")!, 5);
    expect(related.map((p) => p.slug)).toEqual(["rose-oil", "vitamin-e-oil", "almond-oil"]);
  });

  it("validates alsoListedIn references", () => {
    const source = base();
    data(source, 1).products[0]!.alsoListedIn = ["vitamins", "nope", "oils", "oils"];
    const problems = problemsOf(source).join("\n");
    expect(problems).toMatch(/lists its own category/);
    expect(problems).toMatch(/unknown category "nope"/);
    expect(problems).toMatch(/repeats an alsoListedIn category/);
  });

  it("reports duplicate product slugs across files", () => {
    const source = base();
    data(source, 1).products.push({ slug: "rose-oil", name: "Rose Oil 2" });
    expect(problemsOf(source).join("\n")).toMatch(/rose-oil.*duplicates/);
  });

  it("reports unknown categories, segments and attributes", () => {
    const source = base();
    source.productFiles.push({ file: "x.json", data: { category: "nope", products: [] } });
    data(source).products[0]!.attributes = { inciName: "x" };
    categoriesOf(source).categories[0]!.segment = "missing";

    const problems = problemsOf(source).join("\n");
    expect(problems).toMatch(/unknown category "nope"/);
    expect(problems).toMatch(/unknown attribute "inciName"/);
    expect(problems).toMatch(/unknown segment "missing"/);
  });

  it("rejects unexpected fields and malformed slugs", () => {
    const source = base();
    data(source).products[0]!.colour = "red";
    data(source).products[1]!.slug = "Almond Oil";
    const problems = problemsOf(source).join("\n");
    expect(problems).toMatch(/colour/);
    expect(problems).toMatch(/kebab-case/);
  });

  it("reports duplicate option values", () => {
    const source = base();
    data(source).products[1]!.options = { label: "Grade", values: ["BP", "bp"] };
    expect(problemsOf(source).join("\n")).toMatch(/duplicate option values/);
  });
});
