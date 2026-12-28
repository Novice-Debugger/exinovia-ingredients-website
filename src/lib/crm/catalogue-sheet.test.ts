import { describe, expect, it } from "vitest";
import { catalogSource } from "@content/catalog";
import { readXlsx } from "../../../scripts/lib/xlsx.mjs";
import { cloneModel, modelFromSource } from "@/lib/catalog/model";
import { catalogueToXlsx, parseCatalogueSheet, SHEET_COLUMNS } from "./catalogue-sheet";

const model = modelFromSource(catalogSource);
const sheetsOf = (bytes: Uint8Array) =>
  Object.entries(readXlsx(bytes) as Record<string, (string | null)[][]>).map(([name, rows]) => ({
    name,
    rows,
  }));
const header = SHEET_COLUMNS.map((c) => c.header);
const row = (values: Partial<Record<string, string>>) => header.map((h) => values[h] ?? "");
const sheet = (...rows: string[][]) => [{ name: "Ingredients", rows: [header, ...rows] }];
const giloy = model.products.get("giloy-extract-5")!;

describe("catalogue spreadsheet", () => {
  it("round-trips the whole catalogue with no changes", () => {
    const parsed = parseCatalogueSheet(sheetsOf(catalogueToXlsx(model)), model);
    expect(parsed.problems).toEqual([]);
    expect(parsed.changes).toEqual([]);
    expect(parsed.unchanged).toBe(model.products.size);
  });

  it("adds a new ingredient with a fresh web address", () => {
    const parsed = parseCatalogueSheet(
      sheet(
        row({
          Name: "Moringa Leaf Powder",
          Category: "Herbal extracts",
          Industries: "Food & Beverage; Unknown industry",
          Specifications: "Assay: 98%\nMesh: 80",
          "Formulated with": "Giloy Extract (5%)",
        }),
      ),
      model,
    );
    expect(parsed.changes).toHaveLength(1);
    const change = parsed.changes[0]!;
    expect(change).toMatchObject({
      action: "add",
      slug: "moringa-leaf-powder",
      category: "herbal-extracts",
    });
    expect(change.item.product.industries).toEqual(["food-and-beverage"]);
    expect(change.item.product.specifications).toEqual([
      { label: "Assay", value: "98%" },
      { label: "Mesh", value: "80" },
    ]);
    expect(change.item.product.formulatedWith).toEqual(["giloy-extract-5"]);
    expect(parsed.problems).toEqual(["Row 2: unknown industry “Unknown industry” left out."]);
  });

  it("updates by web address, keeping blank cells", () => {
    const parsed = parseCatalogueSheet(
      sheet(row({ "Web address": "giloy-extract-5", Form: "Granules" })),
      model,
    );
    expect(parsed.changes).toHaveLength(1);
    expect(parsed.changes[0]!.fields).toEqual(["form"]);
    expect(parsed.changes[0]!.item.publicNames).toEqual(giloy.publicNames);
  });

  it("matches a row without a web address to an ingredient by name", () => {
    const parsed = parseCatalogueSheet(
      sheet(row({ Name: giloy.product.name.toUpperCase(), Uses: "Teas; Tablets" })),
      model,
    );
    expect(parsed.changes[0]).toMatchObject({ action: "update", slug: "giloy-extract-5" });
  });

  it("leaves out rows it cannot use, and says why", () => {
    const parsed = parseCatalogueSheet(
      sheet(
        row({ Name: "Something", Category: "Spaceships" }),
        row({ Name: "No category" }),
        row({ "Web address": "not-a-real-one", Name: "X" }),
      ),
      model,
    );
    expect(parsed.changes).toEqual([]);
    expect(parsed.problems).toHaveLength(3);
  });

  it("links to an ingredient added further down the same file", () => {
    const parsed = parseCatalogueSheet(
      sheet(
        row({ Name: "Blend A", Category: "Herbal extracts", "Formulated with": "Blend B" }),
        row({ Name: "Blend B", Category: "Herbal extracts" }),
      ),
      cloneModel(model),
    );
    expect(parsed.problems).toEqual([]);
    expect(parsed.changes.find((c) => c.name === "Blend A")!.item.product.formulatedWith).toEqual([
      "blend-b",
    ]);
  });
});
