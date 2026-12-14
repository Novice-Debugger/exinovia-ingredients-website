import { describe, expect, it } from "vitest";
import { resolveAllowIndexing, resolveSiteUrl } from "./site";

describe("resolveSiteUrl", () => {
  it("prefers an explicit NEXT_PUBLIC_SITE_URL and trims trailing slashes", () => {
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_SITE_URL: "https://www.exinovia.com/",
        VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app",
      }),
    ).toBe("https://www.exinovia.com");
  });

  it("falls back to Vercel's production domain", () => {
    expect(
      resolveSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "exinovia-ingredients-website.vercel.app" }),
    ).toBe("https://exinovia-ingredients-website.vercel.app");
  });

  it("uses localhost only when nothing else is configured", () => {
    expect(resolveSiteUrl({})).toBe("http://localhost:3000");
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "  " })).toBe("http://localhost:3000");
  });
});

describe("resolveAllowIndexing", () => {
  it("keeps the site out of search engines unless explicitly allowed", () => {
    expect(resolveAllowIndexing({})).toBe(false);
    expect(resolveAllowIndexing({ ALLOW_INDEXING: "yes" })).toBe(false);
    expect(resolveAllowIndexing({ ALLOW_INDEXING: "true" })).toBe(true);
  });
});
