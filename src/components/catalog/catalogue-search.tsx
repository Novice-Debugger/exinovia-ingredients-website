"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { searchRows, type ListingRow } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils";
import { Highlight } from "./highlight";

/**
 * Catalogue search box. Typing suggests the five best matches; Search (or Enter) and choosing a
 * suggestion update the list. Without scripts it is an ordinary search form.
 */
export function CatalogueSearch({
  action,
  rows,
  labels,
  applied,
  onSearch,
  onOpenChange,
}: {
  action: string;
  rows: ListingRow[];
  /** Category names by id. */
  labels: Map<string, string>;
  /** The search the list shows now. */
  applied: string;
  onSearch: (query: string) => void;
  /** Reports whether suggestions may show, so the band can rise above the filter card. */
  onOpenChange: (open: boolean) => void;
}) {
  const id = useId();
  const [text, setText] = useState(applied);
  const [shownApplied, setShownApplied] = useState(applied);
  const [open, setOpenState] = useState(false);
  const [active, setActive] = useState(-1);
  if (shownApplied !== applied) {
    // Changed by a chip, a link or the back button.
    setShownApplied(applied);
    setText(applied);
  }

  const query = text.trim();
  const listed = open && query !== "";
  const suggestions = listed ? searchRows(rows, query).slice(0, 5) : [];

  function setOpen(next: boolean) {
    setOpenState(next);
    setActive(-1);
    onOpenChange(next);
  }

  function search(value: string) {
    setText(value);
    setOpen(false);
    onSearch(value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!query) return;
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive(Math.max(-1, Math.min(active + step, suggestions.length - 1)));
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "Enter" && suggestions[active]) {
      event.preventDefault();
      search(suggestions[active].name);
    }
  }

  return (
    <div className="on-white relative mx-auto mt-4 max-w-[720px] text-left md:mx-0 md:mt-5 lg:max-w-[640px]">
      <form
        role="search"
        action={action}
        onSubmit={(event) => {
          event.preventDefault();
          search(text);
        }}
        className="flex items-center gap-2 rounded-[14px] bg-canvas p-[5px] pl-3.5 shadow-float focus-within:ring-2 focus-within:ring-cyan-light lg:gap-3 lg:p-1.5 lg:pl-[18px]"
      >
        <Icon
          name="search"
          strokeWidth={2}
          className="size-[18px] shrink-0 text-primary lg:size-5"
        />
        <span className="relative min-w-0 flex-1">
          <input
            type="text"
            name="q"
            role="combobox"
            aria-label="Search by ingredient name, INCI name or CAS number"
            aria-autocomplete="list"
            aria-expanded={listed}
            aria-controls={`${id}-list`}
            aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
            value={text}
            maxLength={100}
            autoComplete="off"
            enterKeyHint="search"
            onChange={(event) => {
              setText(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={onKeyDown}
            placeholder="Name, INCI or CAS number"
            className="h-11 w-full bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle lg:text-[15.5px] lg:placeholder:text-transparent"
          />
          {/* Wide screens have room for the full hint. */}
          {!text && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center text-[15.5px] text-ink-subtle max-lg:hidden"
            >
              Search by ingredient name, INCI name or CAS number
            </span>
          )}
        </span>
        {text && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => search("")}
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-haze text-ink-subtle hover:text-primary"
          >
            <Icon name="close" strokeWidth={2.4} className="size-3" />
          </button>
        )}
        <button
          type="submit"
          aria-label="Search"
          className="flex h-11 shrink-0 items-center justify-center rounded-[11px] bg-primary text-[15px] font-semibold text-white transition-colors hover:bg-primary-hover max-lg:w-11 lg:rounded-xl lg:px-[26px]"
        >
          <Icon name="search" strokeWidth={2.2} className="size-[18px] lg:hidden" />
          <span className="max-lg:hidden">Search</span>
        </button>
      </form>
      {listed && (
        <div className="absolute -inset-x-1.5 top-[60px] z-40 rounded-[14px] border border-line bg-canvas p-1.5 text-ink shadow-menu lg:inset-x-0 lg:top-16 lg:rounded-2xl lg:p-2">
          <p
            id={`${id}-title`}
            className="mx-2.5 my-1 text-[11px] font-bold tracking-[0.12em] text-ink-subtle uppercase"
          >
            Top matches
          </p>
          <div role="listbox" id={`${id}-list`} aria-labelledby={`${id}-title`}>
            {suggestions.map((row, index) => (
              <div
                key={row.slug}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === active}
                // Keeps the focus, and so the list, until the click is done.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => search(row.name)}
                className={cn(
                  "min-h-[52px] cursor-pointer rounded-[10px] px-2.5 py-1.5 hover:bg-frost lg:grid lg:min-h-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-4 lg:px-3",
                  index === active && "bg-frost",
                )}
              >
                <span className="block min-w-0">
                  <span className="block text-[15px] leading-snug font-semibold text-primary">
                    <Highlight text={row.name} query={query} />
                  </span>
                  <span className="block truncate text-[12.5px] leading-snug text-ink-subtle">
                    <span className="lg:hidden">
                      {labels.get(row.category)}
                      {(row.inci || row.cas) && " · "}
                    </span>
                    {[row.inci, row.cas && `CAS ${row.cas}`].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="text-xs font-semibold text-ink-subtle max-lg:hidden">
                  {labels.get(row.category)}
                </span>
              </div>
            ))}
          </div>
          {suggestions.length === 0 && (
            <p className="px-2.5 py-2.5 text-sm text-ink-subtle">
              No ingredient matches yet. Search to send an enquiry for it.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
