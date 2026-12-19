import { describe, expect, it } from "vitest";
import categories from "@content/catalog/categories.json";
import {
  catalogueRedirects,
  legacyCategoryRedirects,
  retiredPageRedirects,
} from "./legacy-redirects";

describe("catalogueRedirects", () => {
  it("sends the former catalogue and category pages to every current category", () => {
    const destinations = catalogueRedirects().map((r) => r.destination);
    expect(destinations.sort()).toEqual(
      ["/ingredients", ...categories.segments.map((s) => `/ingredients/${s.id}`)].sort(),
    );
  });
});

describe("legacyCategoryRedirects", () => {
  it("sends every former category page to an existing category page", () => {
    const redirects = legacyCategoryRedirects();
    expect(redirects).toContainEqual({
      source: "/categories/surfactants",
      destination: "/ingredients/cosmetics",
      permanent: true,
    });
    expect(redirects).toContainEqual({
      source: "/categories",
      destination: "/ingredients",
      permanent: true,
    });
    expect(redirects).toHaveLength(23);
    const segmentIds = new Set(categories.segments.map((s) => s.id));
    for (const r of redirects.slice(1)) {
      expect(segmentIds.has(r.destination.replace("/ingredients/", ""))).toBe(true);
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
