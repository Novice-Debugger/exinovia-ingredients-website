"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { matchOptions, type ListingOption } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils";
import { Highlight } from "./highlight";

interface Choice {
  id: string;
  label: string;
  count?: number;
}

export interface PhoneMenuProps {
  /** Small caption above the value, e.g. "Category". */
  caption: string;
  /** Used in the menu: "Search categories", "All categories". */
  plural: string;
  /** The "all" option; without it the menu only lists `options` (as Sort does). */
  allLabel?: string;
  options: Choice[];
  /** Id of the chosen option; "" for all. */
  selected: string;
  /** Marks the button as changed from the default (default: anything chosen). */
  active?: boolean;
  /** Text for a chosen option that is not in the list. */
  selectedLabel?: string;
  /** Lists with a search box (all but Sort). */
  searchable?: boolean;
  placeholder?: string;
  /** Long lists show this many of their most common options until something is typed. */
  popular?: number;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  hrefFor: (id: string) => string;
  /** Updates the list in place. Without it the options are ordinary page links. */
  onFollow?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * A filter of the phones' filter card: a button in its 2×2 grid, with the caption above the value.
 * The menu opens inside the card below the grid (\`order-last\`, full width), above the search box.
 */
export function PhoneMenu({
  caption,
  plural,
  allLabel,
  options,
  selected,
  active = selected !== "",
  selectedLabel,
  searchable = true,
  placeholder = `Search ${plural}`,
  popular,
  open,
  onToggle,
  onClose,
  hrefFor,
  onFollow,
}: PhoneMenuProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    setQuery("");
  }

  const searching = query.trim() !== "";
  const matches: Choice[] = searching
    ? matchOptions(options as ListingOption[], query).slice(0, 5)
    : options;
  const shown = searching || !popular ? matches : matches.slice(0, popular);
  const value =
    options.find((option) => option.id === selected)?.label ?? selectedLabel ?? allLabel ?? "";

  function onKeyDown(event: KeyboardEvent) {
    if (!open) return;
    if (event.key === "Escape") {
      onClose();
      button.current?.focus();
      return;
    }
    const links = [...(panel.current?.querySelectorAll("a") ?? [])];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      links[Math.min(at + 1, links.length - 1)]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (at > 0) links[at - 1]!.focus();
      else input.current?.focus();
    } else if (event.key === "Enter" && event.target === input.current) {
      event.preventDefault();
      if (searching) links[0]?.click();
    }
  }

  /** Follows an option in place, then closes the menu and returns to its button. */
  function choose(event: MouseEvent<HTMLAnchorElement>) {
    onFollow?.(event);
    if (!event.defaultPrevented) return;
    onClose();
    button.current?.focus({ preventScroll: true });
  }

  function renderOption(option: Choice) {
    const current = option.id === selected;
    const props = {
      href: hrefFor(option.id),
      "aria-current": current ? ("true" as const) : undefined,
      className: cn(
        "flex min-h-11 w-full items-center justify-between gap-2.5 rounded-[10px] px-3 py-2 text-[14.5px] transition-colors hover:bg-frost",
        current ? "bg-ice font-bold text-primary" : "font-medium text-ink",
      ),
    };
    const content = (
      <>
        <span>
          <Highlight text={option.label} query={query} />
        </span>
        {option.count !== undefined && (
          <span className="shrink-0 text-xs font-semibold text-ink-subtle">{option.count}</span>
        )}
      </>
    );
    return (
      <li key={option.id}>
        {onFollow ? (
          <a {...props} onClick={choose}>
            {content}
          </a>
        ) : (
          <Link {...props} prefetch={false} onClick={onClose}>
            {content}
          </Link>
        )}
      </li>
    );
  }

  return (
    <div className="contents" onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={onToggle}
        className={cn(
          "flex h-[54px] min-w-0 items-center justify-between gap-1.5 rounded-xl border px-3 text-left transition-colors",
          open
            ? "border-accent bg-frost shadow-[0_0_0_3px_rgb(33_168_193/0.15)]"
            : active
              ? "border-accent bg-canvas"
              : "border-divider bg-canvas",
        )}
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[10.5px] font-bold tracking-[0.12em] text-ink-subtle uppercase">
            {caption}
            <span className="sr-only">:</span>
          </span>
          <span className="truncate text-[13.5px] font-semibold text-primary">{value}</span>
        </span>
        <Icon
          name="chevron-down"
          strokeWidth={2.4}
          className={cn("size-3 shrink-0 text-ink-subtle", open && "rotate-180")}
        />
      </button>
      {open && (
        <div
          ref={panel}
          id={id}
          className="order-last col-span-full mt-0.5 rounded-[14px] border border-line bg-canvas p-2.5 text-ink shadow-[0_20px_40px_-24px_rgb(23_64_111/0.45)]"
        >
          {searchable && (
            <div className="flex h-11 items-center gap-2.5 rounded-[10px] border border-line bg-surface px-3 focus-within:border-accent">
              <Icon name="search" strokeWidth={2} className="size-4 shrink-0 text-ink-subtle" />
              <input
                ref={input}
                type="text"
                aria-label={`Search ${plural}`}
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={placeholder}
                className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle"
              />
            </div>
          )}
          {searchable && (
            <p
              aria-live="polite"
              className="mx-1 mt-2 mb-1 text-[11px] font-bold tracking-[0.12em] text-ink-subtle uppercase"
            >
              {searching
                ? shown.length === 0
                  ? "No matches"
                  : `Top ${shown.length === 1 ? "match" : `${shown.length} matches`}`
                : popular
                  ? `Popular ${plural}`
                  : `All ${plural}`}
            </p>
          )}
          <ul className="max-h-[330px] overflow-y-auto">
            {!searching && allLabel !== undefined && renderOption({ id: "", label: allLabel })}
            {shown.map((option) => renderOption(option))}
          </ul>
          {searching && shown.length === 0 && (
            <p className="px-3 pb-2 text-sm text-ink-subtle">Try another spelling.</p>
          )}
          {!searching && popular && options.length > popular && (
            <p className="mx-1 mt-1.5 mb-0.5 text-[12.5px] text-ink-subtle">
              Type to search all {options.length} {plural}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
