/**
 * Requirements list ("basket") state as a pure reducer, independent of React and storage so it can be
 * unit-tested and reused. Persistence lives in `src/components/quote/quote-store.ts`.
 */

export interface BasketItem {
  /** Stable id for the line (a product can appear twice with different options). */
  id: string;
  productSlug?: string;
  /** Display name, stored so the list still renders if the catalog changes. */
  name: string;
  categoryName?: string;
  option?: string;
  /** Options the product offers, so the quote page can render a picker. */
  optionLabel?: string;
  optionValues?: string[];
  quantity: number;
  unit: string;
  /** Preferred packaging configuration, e.g. "5 × 1 kg". */
  packaging?: string;
}

export interface BasketState {
  items: BasketItem[];
}

export type BasketAction =
  | { type: "add"; item: BasketItem }
  | {
      type: "update";
      id: string;
      changes: Partial<Pick<BasketItem, "option" | "quantity" | "unit" | "packaging">>;
    }
  | { type: "remove"; id: string }
  | { type: "clear" }
  | { type: "replace"; state: BasketState };

export const emptyBasket: BasketState = { items: [] };

const sameLine = (a: BasketItem, b: BasketItem) =>
  a.productSlug !== undefined
    ? a.productSlug === b.productSlug && (a.option ?? "") === (b.option ?? "")
    : a.name.trim().toLowerCase() === b.name.trim().toLowerCase();

export function basketReducer(state: BasketState, action: BasketAction): BasketState {
  switch (action.type) {
    case "add": {
      // Adding the same product + option again updates the existing line instead of duplicating it.
      const existing = state.items.find((item) => sameLine(item, action.item));
      if (existing) {
        return {
          items: state.items.map((item) =>
            item.id === existing.id
              ? {
                  ...item,
                  quantity: action.item.quantity,
                  unit: action.item.unit,
                  packaging: action.item.packaging ?? item.packaging,
                }
              : item,
          ),
        };
      }
      return { items: [...state.items, action.item] };
    }
    case "update":
      return {
        items: state.items.map((item) =>
          item.id === action.id ? { ...item, ...action.changes } : item,
        ),
      };
    case "remove":
      return { items: state.items.filter((item) => item.id !== action.id) };
    case "clear":
      return emptyBasket;
    case "replace":
      return action.state;
  }
}

/** Defensive parse of persisted state; drops anything malformed rather than crashing. */
export function parseStoredBasket(raw: string | null): BasketState {
  if (!raw) return emptyBasket;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as BasketState).items)) {
      return emptyBasket;
    }
    const items = (parsed as BasketState).items.filter(
      (item): item is BasketItem =>
        !!item &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        typeof item.quantity === "number" &&
        typeof item.unit === "string",
    );
    return { items };
  } catch {
    return emptyBasket;
  }
}
