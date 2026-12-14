import { describe, expect, it } from "vitest";
import categories from "@content/catalog/categories.json";
import { legacyCategoryRedirects } from "./legacy-redirects";

describe("legacyCategoryRedirects", () => {
  it("sends every former category page to its segment page", () => {
    const redirects = legacyCategoryRedirects(categories);
    expect(redirects).toContainEqual({
      source: "/categories/surfactants",
      destination: "/segments/cosmetics-personal-care",
      permanent: true,
    });
    expect(redirects).toContainEqual({
      source: "/categories",
      destination: "/products",
      permanent: true,
    });
    expect(redirects).toHaveLength(categories.categories.length + 1);
    const segmentIds = new Set(categories.segments.map((s) => s.id));
    for (const r of redirects.slice(1)) {
      expect(segmentIds.has(r.destination.replace("/segments/", ""))).toBe(true);
    }
  });
});
