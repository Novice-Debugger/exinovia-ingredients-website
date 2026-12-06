import { describe, expect, it } from "vitest";
import { basketReducer, emptyBasket, parseStoredBasket, type BasketItem } from "./basket";

const item = (overrides: Partial<BasketItem> = {}): BasketItem => ({
  id: "1",
  productSlug: "shea-butter",
  name: "Shea Butter",
  quantity: 1,
  unit: "kg",
  ...overrides,
});

describe("basketReducer", () => {
  it("adds, updates and removes lines", () => {
    let state = basketReducer(emptyBasket, { type: "add", item: item() });
    state = basketReducer(state, {
      type: "update",
      id: "1",
      changes: { quantity: 500, unit: "g" },
    });
    expect(state.items[0]).toMatchObject({ quantity: 500, unit: "g" });
    state = basketReducer(state, { type: "remove", id: "1" });
    expect(state.items).toEqual([]);
  });

  it("merges the same product and option instead of duplicating", () => {
    let state = basketReducer(emptyBasket, { type: "add", item: item({ option: "Refined" }) });
    state = basketReducer(state, {
      type: "add",
      item: item({ id: "2", option: "Refined", quantity: 5 }),
    });
    expect(state.items).toHaveLength(1);
    expect(state.items[0]!.quantity).toBe(5);
  });

  it("keeps different options as separate lines", () => {
    let state = basketReducer(emptyBasket, { type: "add", item: item({ option: "Refined" }) });
    state = basketReducer(state, { type: "add", item: item({ id: "2", option: "Unrefined" }) });
    expect(state.items).toHaveLength(2);
  });

  it("merges custom items by case-insensitive name", () => {
    const custom = (id: string, name: string) => item({ id, productSlug: undefined, name });
    let state = basketReducer(emptyBasket, { type: "add", item: custom("1", "Bakuchiol") });
    state = basketReducer(state, { type: "add", item: custom("2", " bakuchiol ") });
    expect(state.items).toHaveLength(1);
  });

  it("clears", () => {
    const state = basketReducer({ items: [item()] }, { type: "clear" });
    expect(state).toEqual(emptyBasket);
  });
});

describe("parseStoredBasket", () => {
  it("survives missing, corrupt or malformed storage", () => {
    expect(parseStoredBasket(null)).toEqual(emptyBasket);
    expect(parseStoredBasket("{not json")).toEqual(emptyBasket);
    expect(parseStoredBasket(JSON.stringify({ items: "x" }))).toEqual(emptyBasket);
    const stored = JSON.stringify({ items: [item(), { id: 2 }] });
    expect(parseStoredBasket(stored).items).toEqual([item()]);
  });
});
