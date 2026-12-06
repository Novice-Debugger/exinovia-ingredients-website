import { describe, expect, it } from "vitest";
import { createSearchIndex, normalize, searchProducts, type SearchDocument } from "./search";

const doc = (slug: string, name: string, extra: Partial<SearchDocument> = {}): SearchDocument => ({
  slug,
  name,
  aka: [],
  categorySlug: "c",
  categoryName: "Category",
  keywords: [],
  ...extra,
});

const index = createSearchIndex([
  doc("shea-butter", "Shea Butter"),
  doc("cocoa-butter", "Cocoa Butter"),
  doc("ashwagandha-extract", "Ashwagandha Extract", { keywords: ["Withania somnifera", "Root"] }),
  doc("sesame-oil", "Sesame Oil", { aka: ["Til Oil"] }),
  doc("butterfly-pea", "Butterfly Pea Extract", { categorySlug: "herbs" }),
]);

const slugs = (query: string, options?: Parameters<typeof searchProducts>[2]) =>
  searchProducts(index, query, options).map((d) => d.slug);

describe("search", () => {
  it("normalizes case, accents and punctuation", () => {
    expect(normalize("  Crème-Brûlée (BP) ")).toBe("creme brulee bp");
  });

  it("ranks prefix matches on the name first", () => {
    expect(slugs("shea")[0]).toBe("shea-butter");
    expect(slugs("butter")).toEqual(["butterfly-pea", "cocoa-butter", "shea-butter"]);
  });

  it("matches aliases and keywords such as botanical names", () => {
    expect(slugs("til")).toEqual(["sesame-oil"]);
    expect(slugs("withania")).toEqual(["ashwagandha-extract"]);
  });

  it("requires every word to match", () => {
    expect(slugs("cocoa butter")).toEqual(["cocoa-butter"]);
    expect(slugs("cocoa xyz")).toEqual([]);
  });

  it("filters by category and handles empty queries", () => {
    expect(slugs("butter", { categorySlug: "herbs" })).toEqual(["butterfly-pea"]);
    expect(slugs("   ")).toEqual([]);
  });
});
