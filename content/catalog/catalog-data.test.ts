import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createCatalog } from "@/lib/catalog/catalog";
import { hasIcon } from "@/components/ui/icon";
import { catalogSource } from "./index";

/** Guards the real catalog data so editing a JSON file can't silently break the site. */
describe("catalog data", () => {
  const catalog = createCatalog(catalogSource);

  it("is valid", () => {
    expect(catalog.products.length).toBeGreaterThan(0);
  });

  it("registers every product file in content/catalog/index.ts", () => {
    const dir = join(__dirname, "products");
    const onDisk = readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .sort();
    const registered = catalogSource.productFiles.map((f) => f.file).sort();
    expect(registered).toEqual(onDisk);
  });

  it("gives every product group at least one product", () => {
    const empty = catalog.categories.filter((c) => c.productCount === 0).map((c) => c.slug);
    expect(empty).toEqual([]);
  });

  it("uses icons that exist in the icon registry", () => {
    const missing = catalog.segments
      .filter((s) => !hasIcon(s.icon))
      .map((s) => `${s.id}: ${s.icon}`);
    expect(missing).toEqual([]);
  });

  it("points every category illustration at a file in public/", () => {
    for (const segment of catalog.segments) {
      expect(existsSync(join(__dirname, "../../public", segment.image)), segment.image).toBe(true);
    }
  });

  it("gives every segment at least one product group", () => {
    const empty = catalog.segments.filter((s) => s.categoryCount === 0).map((s) => s.id);
    expect(empty).toEqual([]);
  });

  it("shows INCI names on the product page only, never with a verification note", () => {
    for (const segment of catalog.segments) {
      expect(segment.listingAttributes).not.toContain("inci");
      expect(segment.filterAttributes).not.toContain("inci");
    }
    const flagged = catalog.products.filter((p) => /[[\]]/.test(p.attributes?.inci ?? ""));
    expect(flagged.map((p) => p.slug)).toEqual([]);
  });

  it("does not mention supplier names", () => {
    const dir = join(__dirname, "products");
    const blocked = /shreeji|pioneer|silvoneer/i;
    const offending = readdirSync(dir).filter((f) =>
      blocked.test(readFileSync(join(dir, f), "utf8")),
    );
    expect(offending).toEqual([]);
  });
});
