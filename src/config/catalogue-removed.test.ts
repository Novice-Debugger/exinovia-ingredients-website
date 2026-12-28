import { describe, expect, it } from "vitest";
import { removedCatalogueRedirects } from "./catalogue-removed";

describe("removed catalogue redirects", () => {
  it("sends removed ingredients to their category, or the catalogue when it is gone", () => {
    const redirects = removedCatalogueRedirects(
      { products: { "rose-oil": "essential-oils", "old-thing": "gone" }, categories: ["gone"] },
      ["essential-oils"],
    );
    expect(redirects).toEqual([
      {
        source: "/ingredients/:category/rose-oil",
        destination: "/ingredients/essential-oils",
        permanent: true,
      },
      { source: "/ingredients/:category/old-thing", destination: "/ingredients", permanent: true },
      { source: "/ingredients/gone/:slug*", destination: "/ingredients", permanent: true },
    ]);
  });

  it("has nothing to redirect yet", () => {
    expect(removedCatalogueRedirects()).toEqual([]);
  });
});
