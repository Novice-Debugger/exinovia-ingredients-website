/**
 * The customer's enquiry list: ingredients chosen on catalogue and ingredient pages, sent together
 * from the enquiry page. Kept in the browser (localStorage) so it survives moving between pages;
 * nothing is sent to the server until the enquiry form is submitted.
 */

export interface EnquiryListItem {
  slug: string;
  name: string;
  /** Kilograms; undefined when added from a list without choosing a quantity. */
  quantity?: number;
}

const STORAGE_KEY = "exinovia-enquiry-list";
export const MAX_ITEMS = 50;

const EMPTY: readonly EnquiryListItem[] = [];
let items: readonly EnquiryListItem[] | undefined;
const listeners = new Set<() => void>();

function parse(raw: string | null): readonly EnquiryListItem[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return EMPTY;
    return data
      .filter(
        (item): item is EnquiryListItem =>
          typeof item?.slug === "string" && typeof item?.name === "string",
      )
      .map(({ slug, name, quantity }) => ({
        slug,
        name,
        ...(typeof quantity === "number" && quantity > 0 ? { quantity } : {}),
      }))
      .slice(0, MAX_ITEMS);
  } catch {
    return EMPTY;
  }
}

function read(): readonly EnquiryListItem[] {
  if (items) return items;
  try {
    items = parse(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    items = EMPTY; // storage blocked: the list lasts until the page is closed
  }
  return items;
}

function write(next: readonly EnquiryListItem[]) {
  items = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked or full: keep the in-memory list.
  }
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  items = undefined; // changed in another tab
  listeners.forEach((listener) => listener());
}

export const enquiryListStore = {
  subscribe(listener: () => void) {
    if (listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  },
  getSnapshot: read,
  getServerSnapshot: () => EMPTY,
  /** Adds an ingredient, or updates the quantity of one already in the list. */
  add(item: EnquiryListItem) {
    const list = read();
    if (list.some((existing) => existing.slug === item.slug)) {
      write(
        list.map((existing) => (existing.slug === item.slug ? { ...existing, ...item } : existing)),
      );
    } else if (list.length < MAX_ITEMS) {
      write([...list, item]);
    }
  },
  remove(slug: string) {
    write(read().filter((item) => item.slug !== slug));
  },
  clear() {
    write(EMPTY);
  },
};
