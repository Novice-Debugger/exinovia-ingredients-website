import { beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "exinovia-enquiry-list";

async function load(stored?: string) {
  const data = new Map<string, string>(stored === undefined ? [] : [[KEY, stored]]);
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  vi.resetModules();
  const { enquiryListStore } = await import("./list-store");
  return { store: enquiryListStore, data };
}

describe("enquiryListStore", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("adds, updates the quantity, removes and saves", async () => {
    const { store, data } = await load();
    const listener = vi.fn();
    store.subscribe(listener);
    store.add({ slug: "allantoin", name: "Allantoin" });
    store.add({ slug: "menthol", name: "Menthol", quantity: 2 });
    store.add({ slug: "allantoin", name: "Allantoin", quantity: 5 });
    expect(store.getSnapshot()).toEqual([
      { slug: "allantoin", name: "Allantoin", quantity: 5 },
      { slug: "menthol", name: "Menthol", quantity: 2 },
    ]);
    store.remove("allantoin");
    expect(JSON.parse(data.get(KEY)!)).toEqual([{ slug: "menthol", name: "Menthol", quantity: 2 }]);
    expect(listener).toHaveBeenCalledTimes(4);
    store.clear();
    expect(store.getSnapshot()).toEqual([]);
  });

  it("ignores damaged stored data", async () => {
    expect((await load("not json")).store.getSnapshot()).toEqual([]);
    expect(
      (await load('[{"slug":1},{"slug":"a","name":"A","quantity":"x"}]')).store.getSnapshot(),
    ).toEqual([{ slug: "a", name: "A" }]);
  });
});
