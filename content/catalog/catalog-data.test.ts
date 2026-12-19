import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasIcon } from "@/components/ui/icon";
import { createCatalog } from "@/lib/catalog/catalog";
import { catalogSource } from "./index";

/** Guards the real catalog data so editing a JSON file can't silently break the site. */
describe("catalog data", () => {
  const catalog = createCatalog(catalogSource);
  const dir = join(__dirname, "products");
  const productText = readdirSync(dir)
    .map((file) => readFileSync(join(dir, file), "utf8"))
    .join("\n");

  it("is valid, with ingredients in every category", () => {
    expect(catalog.segments.filter((s) => s.productCount === 0).map((s) => s.id)).toEqual([]);
  });

  it("registers every product file in content/catalog/index.ts", () => {
    const registered = catalogSource.productFiles.map((f) => f.file).sort();
    expect(registered).toEqual(readdirSync(dir).sort());
  });

  it("uses icons and illustrations that exist", () => {
    const icons = [...catalog.segments, ...catalog.industries].filter((s) => !hasIcon(s.icon));
    expect(icons.map((s) => s.id)).toEqual([]);
    for (const segment of catalog.segments) {
      expect(existsSync(join(__dirname, "../../public", segment.image)), segment.image).toBe(true);
    }
  });

  it("gives every ingredient a name the A–Z strip can find", () => {
    expect(catalog.products.filter((p) => !/^[A-Z]/i.test(p.name)).map((p) => p.name)).toEqual([]);
  });

  it("publishes no working notes from the workbook", () => {
    expect(
      productText.match(/[^"]*(confirm|verify|verified|to report|supplier)[^"]*/gi),
    ).toBeNull();
  });

  it("makes no health claims", () => {
    const claims =
      /\bpain\b|immunity|blood.?sugar|weight (loss|management)|joint|heart|liver|cures?\b/i;
    const found = catalog.products.flatMap((p) => p.uses.filter((use) => claims.test(use)));
    expect(found).toEqual([]);
  });

  it("does not mention supplier names", () => {
    expect(productText).not.toMatch(/shreeji|pioneer|silvoneer/i);
  });
});
