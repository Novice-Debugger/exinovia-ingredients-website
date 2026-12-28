import { describe, expect, it } from "vitest";
import { CatalogValidationError, createCatalog, type CatalogSource } from "./catalog";
import { introText, metaDescription, overviewParagraphs, sentenceList } from "./copy";
import { productHref } from "./links";
import { toListingRow } from "./view-models";

const segment = (id: string, noun = "an ingredient") => ({
  id,
  name: `${id} ingredients`,
  label: id,
  shortLabel: id,
  noun,
  image: `/categories/${id}.svg`,
  imageAlt: id,
  icon: "leaf",
  description: `About ${id}.`,
});

const source = (changes: Partial<CatalogSource> = {}): CatalogSource => ({
  categories: {
    segments: [segment("cosmetics", "a cosmetic ingredient"), segment("essential-oils")],
    industries: [
      { id: "food", name: "Food & beverage", icon: "leaf" },
      { id: "home-care", name: "Home care", icon: "leaf" },
    ],
  },
  productFiles: [
    {
      file: "cosmetics.json",
      data: {
        category: "cosmetics",
        products: [
          {
            slug: "niacinamide",
            name: "Niacinamide",
            inci: "Niacinamide",
            cas: "98-92-0",
            industries: ["home-care"],
            uses: ["Serums", "toners"],
            specifications: [{ label: "Appearance", value: "White crystalline powder" }],
            formulatedWith: ["clove-oil"],
          },
          { slug: "allantoin", name: "Allantoin" },
        ],
      },
    },
    {
      file: "essential-oils.json",
      data: { category: "essential-oils", products: [{ slug: "clove-oil", name: "Clove Oil" }] },
    },
  ],
  ...changes,
});

const problems = (broken: CatalogSource) => {
  try {
    createCatalog(broken);
  } catch (error) {
    if (error instanceof CatalogValidationError) return error.problems.join("\n");
    throw error;
  }
  return "";
};

const cosmetics = (products: unknown[]) =>
  source({
    productFiles: [{ file: "cosmetics.json", data: { category: "cosmetics", products } }],
  });

describe("createCatalog", () => {
  const catalog = createCatalog(source());

  it("sorts products and counts them per category", () => {
    expect(catalog.products.map((p) => p.slug)).toEqual(["allantoin", "clove-oil", "niacinamide"]);
    expect(catalog.segments.map((s) => s.productCount)).toEqual([2, 1]);
    expect(catalog.getProductsInSegment("cosmetics").map((p) => p.slug)).toEqual([
      "allantoin",
      "niacinamide",
    ]);
  });

  it("gives every product an address under its category", () => {
    const product = catalog.getProduct("niacinamide")!;
    expect(catalog.getSegmentOf(product).id).toBe("cosmetics");
    expect(productHref(product)).toBe("/ingredients/cosmetics/niacinamide");
    expect(toListingRow(catalog, product).industries).toEqual([1]);
  });

  it("reports every data mistake at once", () => {
    const report = problems(
      cosmetics([
        { slug: "a", name: "A", industries: ["space"] },
        { slug: "a", name: "A again", formulatedWith: ["missing"] },
      ]),
    );
    expect(report).toContain('unknown industry "space"');
    expect(report).toContain("duplicates a slug");
    expect(report).toContain('formulated with unknown product "missing"');
  });

  it("rejects unknown fields, unknown categories and bad slugs", () => {
    expect(problems(cosmetics([{ slug: "a", name: "A", color: "red" }]))).toContain("color");
    expect(problems(cosmetics([{ slug: "Bad Slug", name: "A" }]))).toContain("kebab-case");
    expect(
      problems(
        source({ productFiles: [{ file: "x.json", data: { category: "x", products: [] } }] }),
      ),
    ).toContain('unknown category "x"');
  });
});

describe("ingredient page text", () => {
  const catalog = createCatalog(source());

  it("is written from the data", () => {
    const product = catalog.getProduct("niacinamide")!;
    expect(introText(catalog, product)).toMatch(
      /^Niacinamide is a cosmetic ingredient used in serums and toners\./,
    );
    expect(metaDescription(product)).toBe(
      "Buy Niacinamide (INCI: Niacinamide, CAS 98-92-0) from 1 kg for feasible ingredients. Specification shared with your quotation.",
    );
    expect(overviewParagraphs(catalog, product)[0]).toBe(
      "Niacinamide has the INCI name Niacinamide and CAS number 98-92-0. Typical appearance: white crystalline powder.",
    );
  });

  it("reads well without optional details", () => {
    const product = catalog.getProduct("clove-oil")!;
    expect(introText(catalog, product)).toMatch(/^Clove Oil is an oil\. /);
    expect(overviewParagraphs(catalog, product)).toHaveLength(1);
    expect(sentenceList(["a", "b", "c"])).toBe("a, b and c");
  });
});

describe("alternative names from aliases.json", () => {
  it("adds public names as Also known as, skipping repeats, and leaves CRM-only names out", () => {
    const catalog = createCatalog(
      source({
        aliases: {
          niacinamide: { public: ["Vitamin B3", "vitamin b3", "Niacinamide"], crm: ["Niacinamid"] },
          allantoin: { crm: ["Alantoin"] },
        },
      }),
    );
    expect(catalog.getProduct("niacinamide")?.aka).toEqual(["Vitamin B3"]);
    expect(catalog.getProduct("allantoin")?.aka ?? []).toEqual([]);
    expect(JSON.stringify(catalog.products)).not.toContain('Niacinamid"');
  });

  it("reports names for a product that does not exist", () => {
    expect(() => createCatalog(source({ aliases: { "no-such": { public: ["X"] } } }))).toThrow(
      /aliases\.json: unknown product "no-such"/,
    );
  });
});
