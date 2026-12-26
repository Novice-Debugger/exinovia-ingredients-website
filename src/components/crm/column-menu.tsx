"use client";

import { ArrowDownAZ, ArrowUpAZ, ChevronDown, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useAnchoredPosition } from "./floating";

export type ColumnMenuKind = "text" | "date" | "stage";

export interface ColumnMenuProps {
  label: string;
  /** The sort key (sort=<column>_asc / _desc). */
  column: string;
  kind: ColumnMenuKind;
  /** The header search for text columns (c_<search>=…). */
  search?: string;
  /** The list's current address query, without "?". */
  query: string;
  /** Wording for the two sort directions, e.g. ["A to Z", "Z to A"]. */
  sortLabels: [string, string];
  /** For the stage column. */
  stages?: { id: string; label: string }[];
  align?: "left" | "right";
}

const legacySort: Record<string, string> = {
  created_desc: "created_desc",
  created_asc: "created_asc",
  follow_up: "followUp_asc",
  reference: "reference_desc",
};

const optionClass =
  "flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-[13px] text-crm-body hover:bg-crm-hover";

/**
 * A column header with a menu: sort A to Z or Z to A (oldest or newest for dates), and search the
 * column with the top five matching values suggested as you type. Choices change the address,
 * so the list, its counts and the export all follow.
 */
export function ColumnMenu({
  label,
  column,
  kind,
  search,
  query,
  sortLabels,
  stages = [],
  align = "left",
}: ColumnMenuProps) {
  const router = useRouter();
  const id = useId();
  const params = new URLSearchParams(query);
  const sort = legacySort[params.get("sort") ?? ""] ?? params.get("sort") ?? "created_desc";
  const activeSort =
    sort === `${column}_asc` ? "asc" : sort === `${column}_desc` ? "desc" : undefined;
  const dateField = column === "created" ? "created" : "follow_up";
  const searchValue = search ? (params.get(`c_${search}`) ?? "") : "";
  const stageValue = params.get("stage") ?? "active";
  const dateOn =
    kind === "date" &&
    (params.get("date") ?? "follow_up") === dateField &&
    Boolean(params.get("from") || params.get("to"));
  const currentValues = search ? (params.get(`v_${search}`) ?? "").split("\n").filter(Boolean) : [];
  const filtered =
    kind === "text"
      ? Boolean(searchValue) || currentValues.length > 0
      : kind === "stage"
        ? stageValue !== "active"
        : dateOn;

  const [open, setOpen] = useState(false);
  const [text, setText] = useState(searchValue);
  const [options, setOptions] = useState<{ value: string; count: number }[]>([]);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [values, setValues] = useState<{ value: string; count: number }[] | undefined>();
  const [ticked, setTicked] = useState<Set<string>>(() => new Set());
  const [tickError, setTickError] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const request = useRef<AbortController | undefined>(undefined);
  const {
    anchorRef: button,
    panelRef,
    style,
  } = useAnchoredPosition<HTMLButtonElement, HTMLDivElement>(open, {
    width: 290,
    align,
    zIndex: 70,
  });

  const go = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(query);
    for (const [k, v] of Object.entries(changes)) {
      if (v === undefined || v === "") next.delete(k);
      else next.set(k, v);
    }
    next.delete("page");
    setOpen(false);
    router.push(`/admin/enquiries${next.size ? `?${next}` : ""}`);
  };

  const close = (focusButton = false) => {
    setOpen(false);
    if (focusButton) button.current?.focus();
  };

  // Close on a click or focus outside the header cell and its menu.
  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  const suggest = (value: string) => {
    setText(value);
    setActive(-1);
    clearTimeout(timer.current);
    request.current?.abort();
    if (!search || !value.trim()) {
      setOptions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      const controller = new AbortController();
      request.current = controller;
      const url = new URLSearchParams(query);
      url.set("col", search);
      url.set("text", value.trim());
      try {
        const res = await fetch(`/api/admin/enquiries/suggest?${url}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as { values?: { value: string; count: number }[] };
        setOptions(data.values ?? []);
      } catch {
        if (!controller.signal.aborted) setOptions([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
  };

  // The tick list: every value the column holds in the list, loaded when the menu opens.
  const loadValues = async () => {
    if (!search) return;
    setValues(undefined);
    setTickError("");
    const url = new URLSearchParams(query);
    url.set("col", search);
    url.set("mode", "values");
    try {
      const res = await fetch(`/api/admin/enquiries/suggest?${url}`);
      const data = (await res.json()) as { values?: { value: string; count: number }[] };
      const list = data.values ?? [];
      setValues(list);
      setTicked(new Set(currentValues.length ? currentValues : list.map((v) => v.value)));
    } catch {
      setValues([]);
    }
  };
  const shownValues = (values ?? []).filter(
    (v) => !text.trim() || v.value.toLowerCase().includes(text.trim().toLowerCase()),
  );
  const allShownTicked = shownValues.length > 0 && shownValues.every((v) => ticked.has(v.value));
  const applyValues = () => {
    if (!search || !values) return;
    const chosen = values.map((v) => v.value).filter((v) => ticked.has(v));
    if (chosen.length === 0) {
      setTickError("Tick at least one value, or press Clear.");
      return;
    }
    go({
      [`v_${search}`]: chosen.length === values.length ? undefined : chosen.join("\n"),
    });
  };

  const applySearch = (value: string) =>
    search && go({ [`c_${search}`]: value.trim() || undefined });

  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-opt-${i}`;
  const SortIcon = activeSort === "desc" ? ArrowUpAZ : ArrowDownAZ;

  return (
    <div ref={wrap} className="relative inline-flex">
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setText(searchValue);
          setOptions([]);
          if (!open && kind === "text") void loadValues();
          setOpen((v) => !v);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            if (kind === "text") void loadValues();
            setOpen(true);
          }
        }}
        className={cn(
          "-mx-1.5 inline-flex items-center gap-1 rounded-[6px] px-1.5 py-1 text-[11.5px] font-bold tracking-[0.08em] whitespace-nowrap uppercase hover:bg-crm-hover hover:text-primary focus-visible:outline-2 focus-visible:outline-primary",
          (activeSort || filtered) && "text-primary",
        )}
      >
        {label}
        {activeSort && <SortIcon aria-hidden="true" className="size-3.5" />}
        {filtered && <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />}
        <ChevronDown aria-hidden="true" className="size-3.5 opacity-70" />
        <span className="sr-only">
          {activeSort ? `, sorted ${activeSort === "asc" ? sortLabels[0] : sortLabels[1]}` : ""}
          {filtered ? ", filtered" : ""}. Sort and search options
        </span>
      </button>
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label={`${label}: sort and search`}
          style={style}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              close(true);
            }
          }}
          className="rounded-[12px] border border-crm-line bg-canvas p-2 text-[13px] font-normal tracking-normal text-crm-body normal-case shadow-lg"
        >
          <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-bold tracking-[0.08em] text-crm-muted uppercase">
            Sort
          </p>
          {(["asc", "desc"] as const).map((dir, i) => {
            const Icon = dir === "asc" ? ArrowDownAZ : ArrowUpAZ;
            return (
              <button
                key={dir}
                type="button"
                aria-pressed={activeSort === dir}
                onClick={() => go({ sort: `${column}_${dir}` })}
                className={cn(
                  optionClass,
                  activeSort === dir && "bg-crm-blue-soft font-semibold text-primary",
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
                {sortLabels[i]}
              </button>
            );
          })}

          {kind === "text" && search && (
            <div className="mt-2 border-t border-crm-row pt-2">
              <label
                htmlFor={`${id}-input`}
                className="block px-2.5 pb-1.5 text-[11px] font-bold tracking-[0.08em] text-crm-muted uppercase"
              >
                Search {label.toLowerCase()}
              </label>
              <div className="flex h-9 items-center gap-2 rounded-[8px] border border-crm-line px-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                <Search aria-hidden="true" className="size-4 shrink-0 text-crm-muted" />
                <input
                  id={`${id}-input`}
                  // The menu opens for searching, so the box takes focus straight away.
                  autoFocus
                  role="combobox"
                  aria-expanded={options.length > 0}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={active >= 0 ? optionId(active) : undefined}
                  value={text}
                  maxLength={80}
                  autoComplete="off"
                  placeholder={`Search ${label.toLowerCase()}`}
                  onChange={(event) => suggest(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown" && options.length) {
                      event.preventDefault();
                      setActive((a) => (a + 1) % options.length);
                    } else if (event.key === "ArrowUp" && options.length) {
                      event.preventDefault();
                      setActive((a) => (a <= 0 ? options.length - 1 : a - 1));
                    } else if (event.key === "Enter") {
                      event.preventDefault();
                      applySearch(active >= 0 ? options[active]!.value : text);
                    }
                  }}
                  className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-ink outline-none placeholder:text-crm-muted"
                />
              </div>
              <ul
                id={listId}
                role="listbox"
                aria-label={`Suggestions for ${label}`}
                className="mt-1"
              >
                {options.map((o, i) => (
                  <li
                    key={o.value}
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === active}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => applySearch(o.value)}
                    className={cn(
                      optionClass,
                      "cursor-pointer justify-between",
                      i === active && "bg-crm-hover",
                    )}
                  >
                    <span className="truncate">{o.value}</span>
                    <span className="shrink-0 text-xs text-crm-muted">{o.count}</span>
                  </li>
                ))}
              </ul>
              <p className="px-2.5 pt-1 text-xs text-crm-muted" aria-live="polite">
                {!text.trim()
                  ? "Top 5 matches appear as you type. Tick values below to show only those."
                  : loading
                    ? "Looking…"
                    : options.length
                      ? "Pick one, or press Enter to search for what you typed."
                      : "No matches in this list. Press Enter to search anyway."}
              </p>
              {searchValue && (
                <button
                  type="button"
                  onClick={() => applySearch("")}
                  className={cn(optionClass, "mt-1 font-semibold text-primary")}
                >
                  <X aria-hidden="true" className="size-4" />
                  Clear search “{searchValue}”
                </button>
              )}
              <fieldset className="mt-2 border-t border-crm-row pt-1.5">
                <legend className="sr-only">Show only these values</legend>
                <div className="max-h-[196px] overflow-y-auto">
                  {values === undefined ? (
                    <p className="px-2.5 py-1.5 text-xs text-crm-muted">Loading values…</p>
                  ) : shownValues.length === 0 ? (
                    <p className="px-2.5 py-1.5 text-xs text-crm-muted">No values to tick.</p>
                  ) : (
                    <>
                      <label className={cn(optionClass, "cursor-pointer font-semibold")}>
                        <input
                          type="checkbox"
                          checked={allShownTicked}
                          onChange={(event) =>
                            setTicked((prev) => {
                              const next = new Set(prev);
                              for (const v of shownValues)
                                if (event.target.checked) next.add(v.value);
                                else next.delete(v.value);
                              return next;
                            })
                          }
                          className="size-[15px] shrink-0 accent-primary"
                        />
                        Select all
                      </label>
                      {shownValues.map((v) => (
                        <label key={v.value} className={cn(optionClass, "cursor-pointer")}>
                          <input
                            type="checkbox"
                            checked={ticked.has(v.value)}
                            onChange={(event) =>
                              setTicked((prev) => {
                                const next = new Set(prev);
                                if (event.target.checked) next.add(v.value);
                                else next.delete(v.value);
                                return next;
                              })
                            }
                            className="size-[15px] shrink-0 accent-primary"
                          />
                          <span className="min-w-0 flex-1 truncate">{v.value}</span>
                          <span className="shrink-0 text-xs text-crm-muted">{v.count}</span>
                        </label>
                      ))}
                    </>
                  )}
                </div>
                {tickError && (
                  <p role="alert" className="px-2.5 pt-1 text-xs text-crm-red">
                    {tickError}
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-crm-row px-1 pt-2">
                  <button
                    type="button"
                    onClick={() => go({ [`v_${search}`]: undefined, [`c_${search}`]: undefined })}
                    className="rounded-[6px] px-2 py-1.5 text-[13px] font-semibold text-crm-muted hover:bg-crm-hover"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={applyValues}
                    disabled={!values?.length}
                    className="h-8 rounded-[8px] bg-crm-navy px-3.5 text-[13px] font-bold text-white hover:bg-primary disabled:opacity-60"
                  >
                    Apply
                  </button>
                </div>
              </fieldset>
            </div>
          )}

          {kind === "stage" && (
            <div className="mt-2 border-t border-crm-row pt-2">
              <p className="px-2.5 pb-1.5 text-[11px] font-bold tracking-[0.08em] text-crm-muted uppercase">
                Show
              </p>
              {[
                { id: "active", label: "Active enquiries" },
                ...stages,
                { id: "all", label: "All stages" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={stageValue === s.id}
                  onClick={() => go({ stage: s.id === "active" ? undefined : s.id, fu: undefined })}
                  className={cn(
                    optionClass,
                    stageValue === s.id && "bg-crm-blue-soft font-semibold text-primary",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          {kind === "date" && (
            <form
              className="mt-2 border-t border-crm-row px-2.5 pt-2"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                go({
                  date: dateField,
                  from: String(data.get("from") ?? "") || undefined,
                  to: String(data.get("to") ?? "") || undefined,
                });
              }}
            >
              <p className="pb-1.5 text-[11px] font-bold tracking-[0.08em] text-crm-muted uppercase">
                Date range
              </p>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs">
                  From
                  <input
                    type="date"
                    name="from"
                    defaultValue={dateOn ? (params.get("from") ?? "") : ""}
                    className="mt-0.5 h-9 w-full rounded-[8px] border border-crm-line px-2 text-[13px]"
                  />
                </label>
                <label className="text-xs">
                  To
                  <input
                    type="date"
                    name="to"
                    defaultValue={dateOn ? (params.get("to") ?? "") : ""}
                    className="mt-0.5 h-9 w-full rounded-[8px] border border-crm-line px-2 text-[13px]"
                  />
                </label>
              </div>
              <div className="mt-2 flex gap-2">
                <button
                  type="submit"
                  className="h-8 rounded-[8px] bg-primary px-3 text-[13px] font-bold text-white hover:bg-crm-navy"
                >
                  Apply
                </button>
                {dateOn && (
                  <button
                    type="button"
                    onClick={() => go({ date: undefined, from: undefined, to: undefined })}
                    className="h-8 rounded-[8px] px-3 text-[13px] font-semibold text-primary hover:bg-crm-hover"
                  >
                    Clear dates
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
