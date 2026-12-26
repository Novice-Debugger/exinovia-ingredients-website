import {
  filterColumns,
  isEnquirySort,
  type EnquiryFilter,
  type EnquiryView,
  type FilterColumn,
  type FollowUpGroup,
} from "./enquiries";
import { isIsoDate } from "./dates";
import { isSource, isStage } from "./values";

type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export const PAGE_SIZE = 10;
export const ROW_CHOICES = [10, 25, 50, 100] as const;

const views: EnquiryView[] = ["all", "mine", "team", "unassigned", "deleted"];
const followUps: FollowUpGroup[] = ["today", "pending", "overdue"];

/**
 * The enquiry list's filters, page and page size from the address bar. With no stage chosen the
 * list shows active (open) enquiries; stage=all shows every stage.
 */
export function enquiryListParams(params: Params, userId?: string) {
  const stage = one(params.stage);
  const source = one(params.source);
  const owner = one(params.owner);
  const view = one(params.who);
  const fu = one(params.fu);
  const sort = one(params.sort);
  const rows = Number(one(params.rows));
  const page = Math.max(1, Math.min(1000, Number(one(params.page)) || 1));
  const from = one(params.from);
  const to = one(params.to);
  const filter: EnquiryFilter = {
    stage: isStage(stage) ? stage : stage === "all" ? undefined : "active",
    view: views.includes(view as EnquiryView) ? (view as EnquiryView) : "all",
    userId,
    followUp: followUps.includes(fu as FollowUpGroup) ? (fu as FollowUpGroup) : undefined,
    source: isSource(source) ? source : undefined,
    owner: owner === "none" || (owner && /^\d{1,18}$/.test(owner)) ? owner : undefined,
    query: one(params.q)?.slice(0, 120),
    followUpsDue: one(params.due) === "1",
    waitingOnSuppliers: one(params.waiting) === "1",
    sort: isEnquirySort(sort) ? sort : undefined,
    columns: columnSearches(params),
    values: columnValueLists(params),
    dateField: one(params.date) === "created" ? "created" : "follow_up",
    from: isIsoDate(from) ? from : undefined,
    to: isIsoDate(to) ? to : undefined,
  };
  if (!filter.from && !filter.to) filter.dateField = undefined;
  const pageSize = (ROW_CHOICES as readonly number[]).includes(rows) ? rows : PAGE_SIZE;
  return { filter, page, pageSize, stageParam: stage === "all" ? "all" : filter.stage };
}

/** Header-menu searches, one address parameter per column: c_buyer=urea. */
export const columnParam = (column: FilterColumn) => `c_${column}`;

function columnSearches(params: Params): EnquiryFilter["columns"] {
  const out: NonNullable<EnquiryFilter["columns"]> = {};
  for (const column of filterColumns) {
    const value = one(params[columnParam(column)])?.slice(0, 80);
    if (value) out[column] = value;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Header-menu tick lists, one parameter per column, values on separate lines: v_buyer=A%0AB. */
export const valuesParam = (column: FilterColumn) => `v_${column}`;

function columnValueLists(params: Params): EnquiryFilter["values"] {
  const out: NonNullable<EnquiryFilter["values"]> = {};
  for (const column of filterColumns) {
    const raw = one(params[valuesParam(column)]);
    if (!raw) continue;
    const list = [
      ...new Set(
        raw
          .split("\n")
          .map((v) => v.trim().slice(0, 200))
          .filter(Boolean),
      ),
    ];
    if (list.length) out[column] = list.slice(0, 100);
  }
  return Object.keys(out).length ? out : undefined;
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
