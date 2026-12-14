"use client";

import { useSyncExternalStore } from "react";
import { quoteConfig } from "@/config/quote";
import {
  basketReducer,
  emptyBasket,
  parseStoredBasket,
  type BasketAction,
  type BasketItem,
  type BasketState,
} from "@/lib/quote/basket";

/**
 * Browser-side requirements list store. State lives in localStorage (per visitor, survives reloads) and is
 * shared across components with useSyncExternalStore, and across tabs via the `storage` event.
 */

const listeners = new Set<() => void>();
let state: BasketState | null = null;

function read(): BasketState {
  try {
    return parseStoredBasket(window.localStorage.getItem(quoteConfig.storageKey));
  } catch {
    return emptyBasket;
  }
}

function write(next: BasketState) {
  try {
    window.localStorage.setItem(quoteConfig.storageKey, JSON.stringify(next));
  } catch {
    // Storage blocked (private mode, quota). The list still works for this page view.
  }
}

const notify = () => listeners.forEach((listener) => listener());

function onStorage(event: StorageEvent) {
  if (event.key !== quoteConfig.storageKey) return;
  state = read();
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): BasketState | null {
  state ??= read();
  return state;
}

/** On the server and during hydration the list is unknown; `null` lets the UI show a placeholder. */
const getServerSnapshot = (): BasketState | null => null;

function dispatch(action: BasketAction) {
  state = basketReducer(getSnapshot() ?? emptyBasket, action);
  write(state);
  notify();
}

function createId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export const quoteList = {
  add: (item: Omit<BasketItem, "id">) =>
    dispatch({ type: "add", item: { ...item, id: createId() } }),
  update: (
    id: string,
    changes: Partial<Pick<BasketItem, "option" | "quantity" | "unit" | "packaging">>,
  ) => dispatch({ type: "update", id, changes }),
  remove: (id: string) => dispatch({ type: "remove", id }),
  clear: () => dispatch({ type: "clear" }),
};

export function useQuoteList() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const items = snapshot?.items ?? [];
  return { items, count: items.length, ready: snapshot !== null };
}
