import { describe, expect, it } from "vitest";
import { CatalogValidationError, createCatalog, type CatalogSource } from "./catalog";
import { toListing, toSearchDocument } from "./view-models";

const base = (): CatalogSource => ({
  attributes: {
    botanicalName: { label: "Botanical name", format: "italic", group: "identity" },
    partUsed: { label: "Part used" },
    activity: { label: "Traditional use", visibility: "internal" },
  },
  categories: {
    segments: [
      {
        id: "naturals",
        name: "Naturals",
        label: "Naturals",
        shortLabel: "Naturals",
        image: "/categories/test.svg",
        imageAlt: "Naturals",
        headline: "h",
        icon: "leaf",
        accent: "#123456",
        summary: "s",
        description: "d",
        listingAttributes: ["botanicalName"],
      },
      {
        id: "vitamins",
        name: "Vitamins",
        label: "Vitamins",
        shortLabel: "Vitamins",
        image: "/categories/test.svg",
        imageAlt: "Vitamins",
        headline: "h",
        icon: "atom",
        accent: "#123456",
        summary: "s",
        description: "d",
      },
    ],
    categories: [
      { slug: "oils", name: "Oils", segment: "naturals" },
      { slug: "butters", name: "Butters", segment: "naturals" },
      { slug: "vitamins", name: "Vitamins", segment: "vitamins" },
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
            attributes: {
              botanicalName: "Rosa damascena",
              partUsed: "Flower",
              activity: "Cures everything",
            },
          },
          {
            slug: "almond-oil",
            name: "Almond Oil",
            options: { label: "Grade", values: ["BP", "Food"] },
          },
          { slug: "neem-oil", name: "Neem Oil", attributes: { partUsed: "Seed" } },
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
    {
      file: "butters.json",
      data: {
        category: "butters",
        products: [{ slug: "shea-butter", name: "Shea Butter" }],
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
      "shea-butter",
      "vitamin-e-oil",
    ]);
    expect(catalog.getProduct("rose-oil")?.category).toBe("oils");
    expect(catalog.getCategoriesInSegment("naturals").map((c) => c.slug)).toEqual([
      "oils",
      "butters",
    ]);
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
    expect(catalog.getSegment("naturals")).toMatchObject({ categoryCount: 2, productCount: 5 });
    expect(catalog.getSegment("vitamins")).toMatchObject({ categoryCount: 1, productCount: 1 });
  });

  it("lists a segment's products once each, across its groups and cross-listings", () => {
    const catalog = createCatalog(base());
    expect(catalog.getProductsInSegment("naturals").map((p) => p.slug)).toEqual([
      "almond-oil",
      "neem-oil",
      "rose-oil",
      "shea-butter",
      "vitamin-e-oil",
    ]);
    expect(catalog.getSegmentOf(catalog.getProduct("shea-butter")!)?.id).toBe("naturals");
    // The segment of a product is that of its primary group, not of a cross-listing.
    expect(catalog.getSegmentOf(catalog.getProduct("vitamin-e-oil")!)?.id).toBe("vitamins");
  });

  it("never exposes internal attributes", () => {
    const catalog = createCatalog(base());
    const attributes = catalog.getPublicAttributes(catalog.getProduct("rose-oil")!);
    expect(attributes).toEqual([
      {
        key: "botanicalName",
        label: "Botanical name",
        value: "Rosa damascena",
        italic: true,
        group: "identity",
      },
      {
        key: "partUsed",
        label: "Part used",
        value: "Flower",
        italic: false,
        group: "characteristics",
      },
    ]);
  });

  it("rejects internal attributes as public listing columns", () => {
    const source = base();
    categoriesOf(source).segments[0]!.listingAttributes = ["activity"];
    expect(problemsOf(source).join("\n")).toMatch(/internal attribute "activity"/);
  });

  it("rejects unknown or internal filter attributes", () => {
    const source = base();
    categoriesOf(source).segments[0]!.filterAttributes = ["activity", "colour"];
    const problems = problemsOf(source).join("\n");
    expect(problems).toMatch(/filters by internal attribute "activity"/);
    expect(problems).toMatch(/filters by unknown attribute "colour"/);
  });

  it("returns neighbours from the same group first, then the rest of the segment", () => {
    const catalog = createCatalog(base());
    const related = catalog.getRelatedProducts(catalog.getProduct("neem-oil")!, 5);
    expect(related.map((p) => p.slug)).toEqual([
      "rose-oil",
      "vitamin-e-oil",
      "almond-oil",
      "shea-butter",
    ]);
    expect(catalog.getRelatedProducts(catalog.getProduct("neem-oil")!, 2)).toHaveLength(2);
  });

  it("rejects page fields on product groups, which are no longer pages", () => {
    const source = base();
    categoriesOf(source).categories[0]!.description = "A page introduction";
    expect(problemsOf(source).join("\n")).toMatch(/description/);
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

describe("listing view models", () => {
  it("lists every ingredient of a segment with the segment's columns", () => {
    const listing = toListing(createCatalog(base()), "naturals");
    expect(listing.rows.map((r) => r.slug)).toEqual([
      "almond-oil",
      "neem-oil",
      "rose-oil",
      "shea-butter",
      "vitamin-e-oil",
    ]);
    expect(listing.columns.map((c) => c.key)).toEqual(["botanicalName"]);
    // Group names are searchable but not shown as a column.
    expect(listing.rows.find((r) => r.slug === "shea-butter")?.keywords).toEqual(["Butters"]);
    expect(listing.facets).toEqual([]);
  });

  it("derives filters from the data, most common value first", () => {
    const source = base();
    data(source).products.push({
      slug: "sesame-oil",
      name: "Sesame Oil",
      attributes: { partUsed: "Seed" },
    });
    categoriesOf(source).segments[0]!.filterAttributes = ["partUsed"];
    const listing = toListing(createCatalog(source), "naturals");
    expect(listing.facets).toEqual([
      {
        key: "partUsed",
        label: "Part used",
        options: [
          { value: "Seed", count: 2 },
          { value: "Flower", count: 1 },
        ],
      },
    ]);
    // Filter values are carried on every row even when the attribute is not a column.
    expect(listing.rows.find((r) => r.slug === "neem-oil")?.values.partUsed).toBe("Seed");
  });

  it("omits a filter that cannot narrow the list", () => {
    const source = base();
    categoriesOf(source).segments[0]!.filterAttributes = ["botanicalName"];
    expect(toListing(createCatalog(source), "naturals").facets).toEqual([]);
  });

  it("shows the segment as the product's category in search, with group names as keywords", () => {
    const catalog = createCatalog(base());
    const doc = toSearchDocument(catalog, catalog.getProduct("vitamin-e-oil")!);
    expect(doc).toMatchObject({ categorySlug: "vitamins", categoryName: "Vitamins" });
    expect(doc.keywords).toEqual(["Vitamins", "Oils"]);
  });
});
