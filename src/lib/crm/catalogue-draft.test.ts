import { beforeAll, describe, expect, it } from "vitest";
import { catalogSource } from "@content/catalog";
import { createPGliteDb, type Db } from "@/lib/admin/db";
import { modelFromSource } from "@/lib/catalog/model";
import {
  loadDraft,
  removeCategoryDraft,
  removeProductDrafts,
  saveCategoryDraft,
  saveCategoryOrder,
  saveProductDraft,
  summariseChanges,
  undoDraft,
} from "./catalogue-draft";

let db: Db;
beforeAll(async () => {
  db = await createPGliteDb();
}, 60_000);

const published = modelFromSource(catalogSource);
const giloy = published.products.get("giloy-extract-5")!;

describe("catalogue drafts", () => {
  it("lays edits over the published catalogue and lists them", async () => {
    await saveProductDraft(
      db,
      "giloy-extract-5",
      { ...giloy, product: { ...giloy.product, form: "Granules" } },
      "Tester",
    );
    await saveProductDraft(
      db,
      "new-powder",
      {
        category: "herbal-extracts",
        product: {
          slug: "new-powder",
          name: "New Powder",
          industries: [],
          uses: [],
          specifications: [],
          formulatedWith: [],
          alsoUsedWith: [],
        },
        publicNames: [],
        crmNames: [],
      },
      "Tester",
    );
    await removeProductDrafts(db, ["allantoin"], "Tester");
    const draft = await loadDraft(db, published);
    expect(draft.model.products.get("giloy-extract-5")!.product.form).toBe("Granules");
    expect(draft.model.products.has("new-powder")).toBe(true);
    expect(draft.model.products.has("allantoin")).toBe(false);
    expect(draft.model.removed.products.allantoin).toBe("cosmetics");
    expect(draft.changes.map((c) => [c.key, c.action, c.fields])).toEqual([
      ["giloy-extract-5", "changed", ["form"]],
      ["new-powder", "added", []],
      ["allantoin", "removed", []],
    ]);
    expect(summariseChanges(draft.changes)).toBe(
      "1 ingredient added, 1 ingredient changed, 1 ingredient removed",
    );
  });

  it("drops drafts that match the published catalogue again", async () => {
    await saveProductDraft(db, "giloy-extract-5", giloy, "Tester");
    await removeProductDrafts(db, ["new-powder"], "Tester");
    await undoDraft(db, "product", "allantoin");
    const draft = await loadDraft(db, published);
    expect(draft.changes).toEqual([]);
    const rows = await db.query({
      text: "SELECT count(*)::int AS n FROM catalogue_drafts",
      params: [],
    });
    expect(rows[0]!.n).toBe(0);
  });

  it("handles categories: add, reorder, remove", async () => {
    const base = published.segments[0]!;
    await saveCategoryDraft(
      db,
      { ...base, id: "spices", label: "Spices", name: "Spices" },
      "Tester",
    );
    const ids = published.segments.map((s) => s.id);
    await saveCategoryOrder(db, ["spices", ...ids], "Tester");
    await removeCategoryDraft(db, "minerals", "Tester");
    let draft = await loadDraft(db, published);
    expect(draft.model.segments.map((s) => s.id)).toEqual([
      "spices",
      ...ids.filter((i) => i !== "minerals"),
    ]);
    expect(draft.changes.map((c) => c.action).sort()).toEqual(["added", "changed", "removed"]);
    await undoDraft(db, "category", "spices");
    await undoDraft(db, "category", "minerals");
    draft = await loadDraft(db, published);
    // The order row only listed a category that is gone, so it changes nothing now.
    expect(draft.changes).toEqual([]);
  });
});

describe("removing an ingredient other ingredients link to", () => {
  it("drops the links in the published files without listing extra changes", async () => {
    const linked = [...published.products.values()].find(
      (p) => p.product.formulatedWith.length > 0,
    )!;
    const target = linked.product.formulatedWith[0]!;
    await removeProductDrafts(db, [target], "Tester");
    const draft = await loadDraft(db, published);
    expect(draft.changes.map((c) => c.key)).toEqual([target]);
    expect(draft.model.products.get(linked.product.slug)!.product.formulatedWith).not.toContain(
      target,
    );
    await undoDraft(db, "product", target);
  });
});
