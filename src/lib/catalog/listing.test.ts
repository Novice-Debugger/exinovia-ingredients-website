import { describe, expect, it } from "vitest";
import {
  applyListing,
  listingHref,
  matchOptions,
  DEFAULT_PAGE_SIZE,
  pageNumbers,
  parseListingState,
  searchRows,
  productTypeOptions,
  type ListingRow,
  type ListingState,
} from "./listing";

const industryIds = ["cosmetics", "food", "home-care"];
const order = ["cosmetics", "vitamins"];
const row = (name: string, extra: Partial<ListingRow> = {}): ListingRow => ({
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  name,
  category: "cosmetics",
  industries: [0],
  ...extra,
});
const rows = [
  row("Allantoin", { inci: "Allantoin", cas: "97-59-6", uses: ["Face creams", "Lip balms"] }),
  row("Ascorbic Acid", { category: "vitamins", cas: "50-81-7", industries: [1] }),
  row("Niacinamide – Vitamin B3", { inci: "Niacinamide", cas: "98-92-0", industries: [0, 1] }),
  row("Tea Tree Oil", { inci: "Melaleuca Alternifolia Leaf Oil", uses: ["Face creams"] }),
  row("Vitamin C Powder", { category: "vitamins", inci: "Ascorbic Acid", cas: "50-81-7" }),
];
const base: ListingState = { q: "", letter: "", industry: "", use: "", page: 1, show: 10 };
const apply = (state: Partial<ListingState>, list = rows) =>
  applyListing(list, { ...base, ...state }, { industryIds, order });
const names = (list: ListingRow[]) => list.map((r) => r.name);

describe("searchRows", () => {
  it("finds names, INCI names and CAS numbers, names first", () => {
    expect(names(searchRows(rows, "ascorbic acid"))).toEqual(["Ascorbic Acid", "Vitamin C Powder"]);
    expect(names(searchRows(rows, "melaleuca"))).toEqual(["Tea Tree Oil"]);
    expect(names(searchRows(rows, "98-92-0"))).toEqual(["Niacinamide – Vitamin B3"]);
    expect(names(searchRows(rows, "CAS 97-59"))).toEqual(["Allantoin"]);
  });

  it("needs every word to match", () => {
    expect(searchRows(rows, "vitamin tree")).toEqual([]);
    expect(searchRows(rows, "  ")).toHaveLength(rows.length);
  });

  it("forgives small spelling mistakes only when nothing matches as typed", () => {
    expect(names(searchRows(rows, "niacinimide"))).toEqual(["Niacinamide – Vitamin B3"]);
    expect(names(searchRows(rows, "alantoin"))).toEqual(["Allantoin"]);
    expect(searchRows(rows, "zzzz")).toEqual([]);
    expect(searchRows(rows, "tee")).toEqual([]);
  });
});

describe("applyListing", () => {
  it("filters by industry, product type and letter", () => {
    expect(names(apply({ industry: "food" }).rows)).toEqual([
      "Ascorbic Acid",
      "Niacinamide – Vitamin B3",
    ]);
    const result = apply({ industry: "food", letter: "N" });
    expect(names(result.rows)).toEqual(["Niacinamide – Vitamin B3"]);
    // Letters reflect the filters, not the chosen letter.
    expect([...result.letters]).toEqual(["A", "N"]);
    expect(names(apply({ use: "face-creams" }).rows)).toEqual(["Allantoin", "Tea Tree Oil"]);
    expect(apply({ use: "unknown" }).total).toBe(0);
  });

  it("sorts by name either way and by category", () => {
    expect(apply({ sort: "za" }).rows[0]!.name).toBe("Vitamin C Powder");
    expect(names(apply({ sort: "category" }).rows).slice(-2)).toEqual([
      "Ascorbic Acid",
      "Vitamin C Powder",
    ]);
  });

  it("splits long lists into pages and clamps the page number", () => {
    const many = Array.from({ length: DEFAULT_PAGE_SIZE + 1 }, (_, i) => row(`Item ${i + 100}`));
    expect(apply({}, many)).toMatchObject({ total: DEFAULT_PAGE_SIZE + 1, pageCount: 2, page: 1 });
    expect(apply({ page: 9 }, many)).toMatchObject({ page: 2 });
    expect(apply({ page: 9 }, many).rows).toHaveLength(1);
    expect(apply({ show: 50 }, many)).toMatchObject({ pageCount: 1 });
    expect(apply({ letter: "Q" })).toMatchObject({ total: 0, page: 1, pageCount: 1 });
  });
});

describe("menu options", () => {
  it("counts product types, the most common first", () => {
    expect(productTypeOptions(rows)).toEqual([
      { id: "face-creams", label: "Face creams", count: 2 },
      { id: "lip-balms", label: "Lip balms", count: 1 },
    ]);
  });

  it("searches them, beginnings first", () => {
    const option = (label: string, count: number) => ({ id: label, label, count });
    const found = matchOptions(
      [option("Dry shampoos", 9), option("Shampoos", 2), option("Soaps", 5)],
      "Sham",
    );
    expect(found.map((o) => o.label)).toEqual(["Shampoos", "Dry shampoos"]);
  });
});

describe("pageNumbers", () => {
  it("keeps the first, last and neighbouring pages", () => {
    expect(pageNumbers(2, 4)).toEqual([1, 2, 3, 4]);
    expect(pageNumbers(1, 59)).toEqual([1, 2, 3, 4, 5, null, 59]);
    expect(pageNumbers(30, 59)).toEqual([1, null, 29, 30, 31, null, 59]);
    expect(pageNumbers(58, 59)).toEqual([1, null, 55, 56, 57, 58, 59]);
  });
});

describe("addresses", () => {
  it("round-trips a state and leaves defaults out", () => {
    const state: ListingState = {
      q: "oil & wax",
      letter: "T",
      industry: "home-care",
      use: "face-creams",
      sort: "za",
      page: 3,
      show: 50,
    };
    const href = listingHref("/ingredients", state);
    expect(href).toBe(
      "/ingredients?q=oil%20%26%20wax&industry=home-care&use=face-creams&letter=t&sort=za&show=50&page=3",
    );
    expect(parseListingState(new URL(href, "https://x.test").searchParams, industryIds)).toEqual(
      state,
    );
    expect(listingHref("/ingredients", { ...base, sort: "az" })).toBe("/ingredients");
  });

  it("ignores unknown values", () => {
    const params = new URLSearchParams("letter=%C3%A9&industry=space&sort=price&page=-2&show=7");
    expect(parseListingState(params, industryIds)).toEqual({ ...base, sort: undefined });
  });
});
