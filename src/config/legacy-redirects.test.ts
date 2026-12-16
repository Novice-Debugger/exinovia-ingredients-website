import { describe, expect, it } from "vitest";
import categories from "@content/catalog/categories.json";
import { legacyCategoryRedirects, retiredPageRedirects } from "./legacy-redirects";

describe("legacyCategoryRedirects", () => {
  it("sends every former category page to an existing segment page", () => {
    const redirects = legacyCategoryRedirects();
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
    expect(redirects).toHaveLength(23);
    const segmentIds = new Set(categories.segments.map((s) => s.id));
    for (const r of redirects.slice(1)) {
      expect(segmentIds.has(r.destination.replace("/segments/", ""))).toBe(true);
    }
  });
});

describe("retiredPageRedirects", () => {
  it.each([
    ["/industries", "/"],
    ["/approach", "/about"],
    ["/custom-sourcing", "/quote"],
  ])("sends %s to %s", (source, destination) => {
    expect(retiredPageRedirects()).toContainEqual({ source, destination, permanent: true });
  });
});
