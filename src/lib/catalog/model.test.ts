import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { catalogSource } from "@content/catalog";
import {
  catalogueFiles,
  checkModel,
  cloneModel,
  modelFromSource,
  uniqueSlug,
  withRemovals,
} from "./model";

const published = modelFromSource(catalogSource);
const first = [...published.products.values()][0]!;

describe("catalogue model", () => {
  it("writes the published catalogue back byte for byte", () => {
    for (const [path, content] of Object.entries(catalogueFiles(published))) {
      expect(content, path).toBe(readFileSync(join("content/catalog", path), "utf8"));
    }
  });

  it("finds no problems in the published catalogue", () => {
    expect(checkModel(published)).toEqual([]);
  });

  it("reports problems by ingredient name", () => {
    const model = cloneModel(published);
    model.products.set(first.product.slug, {
      ...first,
      product: { ...first.product, industries: ["not-an-industry"] },
    });
    const problems = checkModel(model);
    expect(problems.length).toBe(1);
    expect(problems[0]).toContain(`“${first.product.name}”`);
  });

  it("catches ingredients left in a removed category", () => {
    const model = cloneModel(published);
    model.segments = model.segments.filter((s) => s.id !== first.category);
    expect(checkModel(model).some((p) => p.includes("no longer exists"))).toBe(true);
  });

  it("records removed ingredients and categories, and forgets re-added ones", () => {
    const model = cloneModel(published);
    model.products.delete(first.product.slug);
    const removed = withRemovals(published, model);
    expect(removed.products[first.product.slug]).toBe(first.category);
    model.products.set(first.product.slug, first);
    model.removed = removed;
    expect(withRemovals(published, model).products[first.product.slug]).toBeUndefined();
  });

  it("adds a category with its own file and registry entry", () => {
    const model = cloneModel(published);
    model.segments.push({ ...model.segments[0]!, id: "new-category", label: "New category" });
    const files = catalogueFiles(model);
    expect(JSON.parse(files["products/new-category.json"]!)).toEqual({
      category: "new-category",
      products: [],
    });
    expect(files["index.ts"]).toContain('import newCategory from "./products/new-category.json";');
    expect(files["index.ts"]).toContain('{ file: "new-category.json", data: newCategory }');
    model.products.set(first.product.slug, { ...first, category: "new-category" });
    expect(checkModel(model)).toEqual([]);
  });

  it("makes unique web addresses", () => {
    expect(uniqueSlug("Rose Oil (Bulgarian)", () => false)).toBe("rose-oil-bulgarian");
    expect(uniqueSlug("Rose Oil", (s) => s === "rose-oil")).toBe("rose-oil-2");
  });
});

describe("house rules checked before publishing", () => {
  it("rejects an empty category and health claims", () => {
    const model = cloneModel(published);
    model.segments.push({ ...model.segments[0]!, id: "spices", label: "Spices" });
    model.products.set(first.product.slug, {
      ...first,
      product: { ...first.product, uses: ["Immunity blends"] },
    });
    const problems = checkModel(model);
    expect(problems.some((p) => p.includes("“Spices” has no ingredients"))).toBe(true);
    expect(problems.some((p) => p.includes("health claim"))).toBe(true);
  });
});
