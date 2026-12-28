// @ts-expect-error -- Next.js bundles path-to-regexp without type declarations.
import { pathToRegexp } from "next/dist/compiled/path-to-regexp";
import { describe, expect, it } from "vitest";
import { resolveCrmUrl, resolveSitePart } from "./site";
import { siteSplitRedirects } from "./site-split";

const env = (part: string) => ({
  SITE_PART: part,
  NEXT_PUBLIC_SITE_URL: "https://site.test",
  CRM_URL: "https://crm.test/",
});

/** The first redirect whose source matches, as Next.js applies them in order. */
function redirectFor(part: string, path: string) {
  const matches = (source: string) => (pathToRegexp(source) as RegExp).test(path);
  return siteSplitRedirects(env(part)).find((r) => matches(r.source));
}

describe("site part settings", () => {
  it("reads the part and falls back to both halves", () => {
    expect(resolveSitePart({ SITE_PART: "CRM" })).toBe("crm");
    expect(resolveSitePart({ SITE_PART: "website" })).toBe("website");
    expect(resolveSitePart({})).toBe("all");
    expect(resolveSitePart({ SITE_PART: "other" })).toBe("all");
  });

  it("uses CRM_URL for the CRM, or the website address when unset", () => {
    expect(resolveCrmUrl(env("crm"))).toBe("https://crm.test");
    expect(resolveCrmUrl({ NEXT_PUBLIC_SITE_URL: "https://site.test" })).toBe("https://site.test");
  });
});

describe("site split redirects", () => {
  it("adds nothing when both halves share a domain", () => {
    expect(siteSplitRedirects({})).toEqual([]);
  });

  it("sends the CRM's addresses on the website to the CRM domain", () => {
    expect(redirectFor("website", "/admin")?.destination).toBe("https://crm.test/admin");
    expect(redirectFor("website", "/admin/enquiries")?.destination).toBe(
      "https://crm.test/admin/:path*",
    );
    expect(redirectFor("website", "/api/admin/google/callback")).toBeDefined();
    expect(redirectFor("website", "/api/cron/mail-sync")).toBeDefined();
    for (const path of ["/", "/ingredients/cosmetics", "/contact", "/api/enquiries/quote"]) {
      expect(redirectFor("website", path)).toBeUndefined();
    }
  });

  it("opens the CRM from the CRM domain's home page", () => {
    expect(redirectFor("crm", "/")?.destination).toBe("/admin");
  });

  it("sends website pages on the CRM domain to the website", () => {
    for (const path of [
      "/ingredients/cosmetics/allantoin",
      "/contact",
      "/blogs",
      "/administration",
    ]) {
      expect(redirectFor("crm", path)?.destination).toBe("https://site.test/:path");
    }
  });

  it("keeps the CRM, its API and files on the CRM domain", () => {
    for (const path of [
      "/admin",
      "/admin/login",
      "/admin/enquiries/EI-ENQ-2026-10001",
      "/api/admin/google/callback",
      "/api/cron/mail-sync",
      "/_next/static/chunks/app.js",
      "/robots.txt",
      "/icon.svg",
      "/brand/logo-mark.svg",
    ]) {
      expect(redirectFor("crm", path)).toBeUndefined();
    }
  });
});
