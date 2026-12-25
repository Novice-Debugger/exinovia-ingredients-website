import type { EnquiryFilter } from "./enquiries";
import { isSource, isStage } from "./values";

type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export const PAGE_SIZE = 25;

/** The enquiry list's filters, page and view from the address bar. */
export function enquiryListParams(params: Params) {
  const stage = one(params.stage);
  const source = one(params.source);
  const owner = one(params.owner);
  const page = Math.max(1, Math.min(1000, Number(one(params.page)) || 1));
  const filter: EnquiryFilter = {
    stage: isStage(stage) ? stage : undefined,
    source: isSource(source) ? source : undefined,
    owner: owner === "none" || (owner && /^\d{1,18}$/.test(owner)) ? owner : undefined,
    query: one(params.q)?.slice(0, 120),
    followUpsDue: one(params.due) === "1",
    waitingOnSuppliers: one(params.waiting) === "1",
  };
  return {
    filter,
    page,
    view: one(params.view) === "board" ? ("board" as const) : ("list" as const),
  };
}

/** The list's address with some parameters changed (undefined removes one). */
export function enquiriesHref(params: Params, changes: Record<string, string | undefined>) {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const v = one(value);
    if (v) next.set(key, v);
  }
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined) next.delete(key);
    else next.set(key, value);
  }
  if (!("page" in changes)) next.delete("page");
  const query = next.toString();
  return `/admin/enquiries${query ? `?${query}` : ""}`;
}
