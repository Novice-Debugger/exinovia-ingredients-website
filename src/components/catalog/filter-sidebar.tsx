"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Icon } from "@/components/ui/icon";
import { LETTERS, matchOptions, type ListingOption } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils";
import { Highlight } from "./highlight";
import { LetterLink } from "./list-menus";

type FollowLink = (event: MouseEvent<HTMLAnchorElement>) => void;

interface Choice {
  id: string;
  label: string;
  count?: number;
}

/** How many product types the "Used for" list shows before anything is typed. */
const POPULAR = 8;

export interface FilterSidebarProps {
  categories: ListingOption[];
  /** "" for all ingredients. */
  categoryId: string;
  categoryHref: (id: string) => string;
  industries: ListingOption[];
  industryId: string;
  industryHref: (id: string) => string;
  uses: ListingOption[];
  useId: string;
  /** Text for a chosen product type that is not in the list. */
  useLabel?: string;
  useHref: (id: string) => string;
  letter: string;
  /** Letters with at least one ingredient in the list. */
  letters: Set<string>;
  letterHref: (letter: string) => string;
  sortOptions: { id: string; label: string }[];
  sort: string;
  sortLabel: string;
  sortHref: (id: string) => string;
  /** Updates the list in place (see CatalogueBrowser). */
  onFollow: FollowLink;
  className?: string;
}

/**
 * The catalogue filters in a column beside the list (tablets and larger): category, industry,
 * product type, A–Z and sort, in collapsible sections. Every option is a link to its own list.
 */
export function FilterSidebar({
  categories,
  categoryId,
  categoryHref,
  industries,
  industryId,
  industryHref,
  uses,
  useId,
  useLabel,
  useHref,
  letter,
  letters,
  letterHref,
  sortOptions,
  sort,
  sortLabel,
  sortHref,
  onFollow,
  className,
}: FilterSidebarProps) {
  const aside = useRef<HTMLElement>(null);
  const [top, setTop] = useState<number>();

  // Sticks under the header when it fits on the screen; a taller column scrolls with the page
  // until its end is in view, so every section can be reached.
  useEffect(() => {
    const element = aside.current;
    if (!element) return;
    const update = () => {
      const below = window.matchMedia("(min-width: 64rem)").matches ? 108 : 100;
      setTop(Math.min(below, window.innerHeight - element.offsetHeight - 24));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <aside
      ref={aside}
      aria-label="Filters"
      style={top === undefined ? undefined : { top }}
      className={cn(
        "sticky top-[100px] flex flex-col gap-2.5 rounded-[18px] border border-line bg-canvas px-3.5 py-[18px] shadow-[0_24px_48px_-32px_rgb(23_64_111/0.45)] lg:top-[108px] lg:px-5 lg:py-[22px]",
        className,
      )}
    >
      <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-primary uppercase">
        <Icon name="filter" strokeWidth={2.2} className="size-3.5" />
        Filter by
      </p>

      <Section title="Category">
        <RadioList label="Category">
          {[{ id: "", label: "All ingredients" }, ...categories].map((option) => (
            <li key={option.id}>
              <Link
                href={categoryHref(option.id)}
                prefetch={false}
                aria-current={option.id === categoryId ? "true" : undefined}
                className={radioClass(option.id === categoryId)}
              >
                <RadioContent option={option} current={option.id === categoryId} />
              </Link>
            </li>
          ))}
        </RadioList>
      </Section>

      <Section title="Industry">
        <RadioList label="Industry">
          {[{ id: "", label: "All industries" }, ...industries].map((option) => (
            <li key={option.id}>
              <RadioLink
                option={option}
                current={option.id === industryId}
                href={industryHref(option.id)}
                onFollow={onFollow}
              />
            </li>
          ))}
        </RadioList>
      </Section>

      <Section title="Used for">
        <UsedFor
          options={uses}
          selected={useId}
          selectedLabel={useLabel}
          hrefFor={useHref}
          onFollow={onFollow}
        />
      </Section>

      <Section title="Browse A–Z">
        <nav aria-label="Browse ingredients A to Z">
          <ul className="grid grid-cols-7 gap-1 pb-2.5">
            {["", ...LETTERS].map((item) => (
              <li key={item}>
                <LetterLink
                  letter={item}
                  current={item === letter}
                  available={!item || letters.has(item)}
                  href={letterHref(item)}
                  onFollow={onFollow}
                />
              </li>
            ))}
          </ul>
        </nav>
      </Section>

      <div className="flex flex-col gap-2 border-t border-hairline pt-4">
        <p
          aria-hidden="true"
          className="text-[11.5px] font-bold tracking-[0.14em] text-ink-subtle uppercase"
        >
          Sort by
        </p>
        <SortDropdown
          value={sortLabel}
          options={sortOptions}
          current={sort}
          hrefFor={sortHref}
          onFollow={onFollow}
        />
      </div>
    </aside>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="group border-t border-hairline pt-1">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-md pt-3 pb-2 text-[11.5px] font-bold tracking-[0.14em] text-ink-subtle uppercase hover:text-primary [&::-webkit-details-marker]:hidden">
        {title}
        <Icon
          name="chevron-down"
          strokeWidth={2.4}
          className="size-3 shrink-0 -rotate-90 group-open:rotate-0"
        />
      </summary>
      {children}
    </details>
  );
}

function RadioList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="flex flex-col gap-px pb-2.5">
      {children}
    </ul>
  );
}

const radioClass = (current: boolean) =>
  cn(
    "flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2 py-1 text-left text-sm leading-[1.3] transition-colors hover:bg-frost",
    current ? "font-bold text-primary" : "font-medium text-ink",
  );

/** The look of a radio button; the link itself says it is the current choice (aria-current). */
function RadioContent({
  option,
  current,
  query = "",
}: {
  option: Choice;
  current: boolean;
  query?: string;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "size-4 shrink-0 rounded-full bg-canvas",
          current ? "border-[5px] border-primary" : "border-[1.5px] border-[#b9c6d6]",
        )}
      />
      <span className="min-w-0 flex-1">
        <Highlight text={option.label} query={query} />
      </span>
      {option.count !== undefined && (
        <span className="shrink-0 text-xs font-semibold text-ink-subtle">{option.count}</span>
      )}
    </>
  );
}

function RadioLink({
  option,
  current,
  href,
  onFollow,
  query,
}: {
  option: Choice;
  current: boolean;
  href: string;
  onFollow: FollowLink;
  query?: string;
}) {
  return (
    <a
      href={href}
      onClick={onFollow}
      aria-current={current ? "true" : undefined}
      className={radioClass(current)}
    >
      <RadioContent option={option} current={current} query={query} />
    </a>
  );
}

/** Product types: the most common ones, or the matches for what is typed. */
function UsedFor({
  options,
  selected,
  selectedLabel,
  hrefFor,
  onFollow,
}: {
  options: ListingOption[];
  selected: string;
  selectedLabel?: string;
  hrefFor: (id: string) => string;
  onFollow: FollowLink;
}) {
  const [query, setQuery] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const searching = query.trim() !== "";
  const shown: Choice[] = searching
    ? matchOptions(options, query).slice(0, POPULAR)
    : options.slice(0, POPULAR);
  // A chosen product type outside the popular ones stays in view.
  if (!searching && selected && !shown.some((option) => option.id === selected)) {
    shown.unshift(
      options.find((option) => option.id === selected) ?? {
        id: selected,
        label: selectedLabel ?? selected,
      },
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const first = list.current?.querySelector("a");
    if (event.key === "Enter") {
      event.preventDefault();
      if (searching) first?.click();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      first?.focus();
    } else if (event.key === "Escape" && query) {
      setQuery("");
    }
  }

  return (
    <div className="pb-2.5">
      <label className="mt-0.5 mb-1.5 flex h-10 items-center gap-2 rounded-[10px] border border-line bg-surface px-3 focus-within:border-accent">
        <Icon name="search" strokeWidth={1.8} className="size-[15px] shrink-0 text-ink-subtle" />
        <span className="sr-only">Search products</span>
        <input
          type="text"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search products, e.g. shampoo"
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-subtle"
        />
      </label>
      <p
        aria-live="polite"
        className="mx-0.5 mt-0.5 mb-1 text-[10.5px] font-bold tracking-[0.12em] text-ink-subtle uppercase"
      >
        {searching
          ? shown.length === 0
            ? "No matches"
            : `Top ${shown.length === 1 ? "match" : `${shown.length} matches`}`
          : "Popular products"}
      </p>
      <ul ref={list} aria-label="Used for" className="flex flex-col gap-px">
        {!searching && (
          <li>
            <RadioLink
              option={{ id: "", label: "All products" }}
              current={!selected}
              href={hrefFor("")}
              onFollow={onFollow}
            />
          </li>
        )}
        {shown.map((option) => (
          <li key={option.id}>
            <RadioLink
              option={option}
              current={option.id === selected}
              href={hrefFor(option.id)}
              onFollow={(event) => {
                onFollow(event);
                if (event.defaultPrevented) setQuery("");
              }}
              query={query}
            />
          </li>
        ))}
      </ul>
      {searching && shown.length === 0 && (
        <p className="px-2 pt-1 text-[13px] text-ink-subtle">Try another spelling.</p>
      )}
      {!searching && options.length > POPULAR && (
        <p className="mx-1.5 mt-1.5 text-[12.5px] text-ink-subtle">
          Type to search all {options.length} products
        </p>
      )}
    </div>
  );
}

function SortDropdown({
  value,
  options,
  current,
  hrefFor,
  onFollow,
}: {
  value: string;
  options: { id: string; label: string }[];
  current: string;
  hrefFor: (id: string) => string;
  onFollow: FollowLink;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [open]);

  return (
    <div
      ref={box}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-[10px] border bg-canvas px-3.5 text-sm font-semibold text-ink-subtle transition-colors hover:border-accent",
          open ? "border-accent" : "border-divider",
        )}
      >
        <span className="flex-1 text-left text-primary">
          <span className="sr-only">Sort by: </span>
          {value}
        </span>
        <Icon
          name="chevron-down"
          strokeWidth={2.4}
          className={cn("size-3 shrink-0", open && "rotate-180")}
        />
      </button>
      {open && (
        <ul className="mt-1.5 rounded-xl border border-line bg-canvas p-1.5 shadow-float">
          {options.map((option) => (
            <li key={option.id}>
              <a
                href={hrefFor(option.id)}
                onClick={(event) => {
                  onFollow(event);
                  setOpen(false);
                  button.current?.focus({ preventScroll: true });
                }}
                aria-current={option.id === current ? "true" : undefined}
                className={cn(
                  "flex min-h-10 items-center rounded-lg px-3 text-sm text-ink transition-colors hover:bg-frost",
                  option.id === current ? "bg-ice font-bold" : "font-medium",
                )}
              >
                {option.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
