"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { matchOptions, type ListingOption } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils";
import { Highlight } from "./highlight";

export interface FilterMenuProps {
  /** Shown before the value, e.g. "Category". */
  label: string;
  /** Phones have room for the label only where the value needs it. */
  labelOnPhones?: boolean;
  /** Used in the menu: "Search categories", "All categories". */
  plural: string;
  allLabel: string;
  /** Shorter wording of `allLabel` for phones. */
  allLabelOnPhones?: string;
  options: ListingOption[];
  /** Id of the chosen option; "" for all. */
  selected: string;
  /** Text for a chosen option that is not in the list. */
  selectedLabel?: string;
  placeholder?: string;
  /** Long lists show this many of their most common options until something is typed. */
  popular?: number;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  /** The address for an option; "" is "all". */
  hrefFor: (id: string) => string;
  /** Updates the list in place. Without it the options are ordinary page links. */
  onFollow?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

const optionClass =
  "flex min-h-11 w-full items-center justify-between gap-2.5 rounded-[10px] px-3 py-2 text-[14.5px] transition-colors hover:bg-frost lg:min-h-10 lg:text-sm";

/**
 * Filter button with a searchable menu. From `lg` the menu opens under its button; on phones it
 * opens inside the filter card, below all the buttons (the card is a grid, see `order-last`).
 */
export function FilterMenu({
  label,
  labelOnPhones = false,
  plural,
  allLabel,
  allLabelOnPhones = allLabel,
  options,
  selected,
  selectedLabel,
  placeholder = `Search ${plural}`,
  popular,
  open,
  onToggle,
  onClose,
  hrefFor,
  onFollow,
}: FilterMenuProps) {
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

  useEffect(() => {
    // On phones the keyboard would cover the menu.
    if (open && window.matchMedia("(min-width: 64rem)").matches) input.current?.focus();
  }, [open]);

  const searching = query.trim() !== "";
  const matches = searching ? matchOptions(options, query).slice(0, 5) : options;
  const shown = searching || !popular ? matches : matches.slice(0, popular);
  const value = options.find((option) => option.id === selected)?.label ?? selectedLabel;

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

  function renderOption(option: { id: string; label: string; count?: number }, first = false) {
    const current = option.id === selected;
    const props = {
      href: hrefFor(option.id),
      "aria-current": current ? ("true" as const) : undefined,
      className: cn(
        optionClass,
        current ? "bg-ice font-bold" : "font-medium",
        first && !current && "bg-frost",
        option.id ? "text-ink" : "text-primary",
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
          <a
            {...props}
            onClick={(event) => {
              onFollow(event);
              if (!event.defaultPrevented) return;
              onClose();
              button.current?.focus({ preventScroll: true });
            }}
          >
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
    <div className="contents lg:relative lg:order-2 lg:block" onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={onToggle}
        className={cn(
          "order-3 flex h-11 min-w-0 items-center justify-between gap-1.5 rounded-xl border px-3 text-left text-[13px] font-semibold text-ink-subtle transition-colors hover:border-accent lg:h-[42px] lg:gap-2 lg:rounded-[10px] lg:px-3.5 lg:text-sm",
          open || selected ? "border-accent" : "border-divider",
          open ? "bg-frost" : "bg-canvas",
        )}
      >
        <span className="flex min-w-0 gap-1">
          <span className={cn("shrink-0", !labelOnPhones && "max-lg:sr-only")}>{label}:</span>
          <span className="truncate text-primary lg:max-w-[170px]">
            {value ?? (
              <>
                <span className="lg:hidden">{allLabelOnPhones}</span>
                <span className="max-lg:hidden">{allLabel}</span>
              </>
            )}
          </span>
        </span>
        <Icon
          name="chevron-down"
          strokeWidth={2.4}
          className={cn("size-3 shrink-0 transition-transform", open && "rotate-180")}
        />
      </button>
      {/* Closed short menus stay in the page, unseen, so search engines find the lists they link to. */}
      {(open || !popular) && (
        <div
          ref={panel}
          id={id}
          className={
            open
              ? "order-last col-span-full mt-0.5 rounded-[14px] border border-line bg-canvas p-2.5 text-ink shadow-float lg:absolute lg:top-[50px] lg:left-0 lg:z-30 lg:mt-0 lg:w-80 lg:rounded-2xl"
              : "hidden"
          }
        >
          <div className="flex h-11 items-center gap-2.5 rounded-[10px] border border-line bg-surface px-3 focus-within:border-accent lg:h-[42px]">
            <Icon name="search" strokeWidth={2} className="size-4 shrink-0 text-ink-subtle" />
            <input
              ref={input}
              type="text"
              aria-label={`Search ${plural}`}
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={placeholder}
              className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle lg:text-[14.5px]"
            />
          </div>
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
          <ul className="max-h-[280px] overflow-y-auto lg:max-h-[300px]">
            {!searching && renderOption({ id: "", label: allLabel })}
            {shown.map((option, index) => renderOption(option, searching && index === 0))}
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
