"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useEnquiryList } from "@/components/enquiry/use-enquiry-list";
import { Icon } from "@/components/ui/icon";
import { enquiryLink } from "@/config/navigation";
import { CATALOGUE_PATH } from "@/lib/catalog/links";
import {
  applyListing,
  LETTERS,
  listingHref,
  PAGE_SIZES,
  parseListingState,
  productTypeOptions,
  type ListingOption,
  type ListingRow,
  type ListingSort,
  type ListingState,
  type PageSize,
} from "@/lib/catalog/listing";
import { cn, pluralize } from "@/lib/utils";
import { CARD_MARGIN, CatalogueBand, LIST_MARGIN } from "./catalogue-band";
import { CatalogueSearch } from "./catalogue-search";
import { CatalogueCards } from "./catalogue-cards";
import { FilterMenu } from "./filter-menu";
import { LetterLink, LetterMenu, SortMenu } from "./list-menus";
import { Pagination } from "./pagination";

export interface CatalogueBrowserProps {
  /** Breadcrumb, title and introduction. */
  heading: ReactNode;
  headingId: string;
  /** The ingredients of this page: all of them, or one category's. Sorted by name. */
  rows: ListingRow[];
  segments: ListingOption[];
  industries: { id: string; name: string }[];
  /** Id of the category this page shows; undefined for the whole catalogue. */
  segmentId?: string;
}

type MenuName = "category" | "industry" | "use" | "letter" | "sort";

/**
 * Catalogue search, filters, A–Z and table. Every list has its own address (real links, rendered by
 * the server); in the browser the same links update the list in place and the address with it.
 */
export function CatalogueBrowser({
  heading,
  headingId,
  rows,
  segments,
  industries,
  segmentId,
}: CatalogueBrowserProps) {
  const basePath = segmentId ? `${CATALOGUE_PATH}/${segmentId}` : CATALOGUE_PATH;
  const searchParams = useSearchParams();
  const industryIds = useMemo(() => industries.map((industry) => industry.id), [industries]);
  const state = useMemo(
    () => parseListingState(searchParams, industryIds),
    [searchParams, industryIds],
  );
  const order = useMemo(() => segments.map((segment) => segment.id), [segments]);
  const result = useMemo(
    () => applyListing(rows, state, { industryIds, order }),
    [rows, state, industryIds, order],
  );
  const labels = useMemo(() => new Map(segments.map((s) => [s.id, s.label])), [segments]);
  const productTypes = useMemo(() => productTypeOptions(rows), [rows]);
  const industryOptions = useMemo(
    () =>
      industries.map(({ id, name }, index) => ({
        id,
        label: name,
        count: rows.filter((row) => row.industries.includes(index)).length,
      })),
    [industries, rows],
  );
  const added = useEnquiryList().length;

  const [menu, setMenu] = useState<MenuName | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const listTop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (event: Event) => {
      if (!card.current?.contains(event.target as Node)) setMenu(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [menu]);

  const href = (changes: Partial<ListingState>) =>
    listingHref(basePath, { ...state, page: 1, ...changes });

  function onSearch(value: string) {
    const q = value.trim().slice(0, 100);
    if (q !== state.q) window.history.pushState(null, "", href({ q, letter: "" }));
    // On phones the list starts below the filters.
    if (q && !window.matchMedia("(min-width: 64rem)").matches) {
      (document.activeElement as HTMLElement | null)?.blur();
      listTop.current?.scrollIntoView({ block: "start" });
    }
  }

  /** Follows a list link in place; modified clicks (new tab, …) keep their usual behaviour. */
  function follow(event: MouseEvent<HTMLAnchorElement>): boolean {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return false;
    }
    event.preventDefault();
    window.history.pushState(null, "", event.currentTarget.href);
    return true;
  }

  function followToTop(event: MouseEvent<HTMLAnchorElement>) {
    if (!follow(event)) return;
    listTop.current?.scrollIntoView({ block: "start" });
    listTop.current?.focus({ preventScroll: true });
  }

  /** The link that was used disappears, so the focus moves to the list. */
  function removeFilter(event: MouseEvent<HTMLAnchorElement>) {
    if (follow(event)) listTop.current?.focus({ preventScroll: true });
  }

  const menuProps = (name: MenuName) => ({
    open: menu === name,
    onToggle: () => setMenu(menu === name ? null : name),
    onClose: () => setMenu(null),
  });

  const sort: ListingSort | "best" = state.sort ?? (state.q ? "best" : "az");
  const sortOptions: { id: ListingSort; label: string }[] = [
    { id: "az", label: "Name A–Z" },
    { id: "za", label: "Name Z–A" },
    ...(segmentId ? [] : [{ id: "category" as const, label: "Category" }]),
  ];
  const sortLabel = sortOptions.find((option) => option.id === sort)?.label ?? "Best match";
  const industryName = industries.find((industry) => industry.id === state.industry)?.name;
  const productType =
    productTypes.find((option) => option.id === state.use)?.label ?? state.use.replace(/-/g, " ");
  // The search and filters stay when the category changes; a letter or page does not.
  const categoryHref = (id: string) =>
    listingHref(id ? `${CATALOGUE_PATH}/${id}` : CATALOGUE_PATH, {
      q: state.q,
      industry: state.industry,
      use: state.use,
      sort: state.sort,
      show: state.show,
    });
  const chips = [
    ...(state.q ? [{ label: `“${state.q}”`, href: href({ q: "" }) }] : []),
    ...(industryName ? [{ label: industryName, href: href({ industry: "" }) }] : []),
    ...(state.use ? [{ label: `Used for: ${productType}`, href: href({ use: "" }) }] : []),
    ...(state.letter ? [{ label: `Starts with ${state.letter}`, href: href({ letter: "" }) }] : []),
  ];
  const clearHref = listingHref(basePath, { show: state.show });
  const firstShown = (result.page - 1) * state.show + 1;

  return (
    <>
      <CatalogueBand
        labelledBy={headingId}
        photo
        // Suggestions open over the filter card.
        className={cn("pb-[66px] lg:pb-[70px]", suggesting ? "z-20" : "z-[5]")}
      >
        {heading}
        <CatalogueSearch
          action={basePath}
          rows={rows}
          labels={labels}
          applied={state.q}
          onSearch={onSearch}
          onOpenChange={(open) => {
            setSuggesting(open);
            if (open) setMenu(null);
          }}
        />
      </CatalogueBand>

      <div
        ref={card}
        role="group"
        aria-label="Filter ingredients"
        className={cn(
          "relative z-10 -mt-[46px] rounded-2xl border border-line bg-canvas p-3 shadow-float lg:-mt-10 lg:pr-3.5 lg:pl-5",
          CARD_MARGIN,
        )}
      >
        <div className="grid grid-cols-2 items-center gap-2 md:grid-cols-4 lg:flex lg:flex-wrap lg:gap-2.5">
          <span className="order-1 inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-ink-subtle uppercase md:col-span-2 lg:mr-1 lg:text-xs">
            <Icon name="filter" strokeWidth={2} className="size-3.5" />
            <span className="lg:max-xl:sr-only">Filter by</span>
          </span>
          <FilterMenu
            {...menuProps("category")}
            label="Category"
            plural="categories"
            allLabel="All ingredients"
            options={segments}
            selected={segmentId ?? ""}
            hrefFor={categoryHref}
          />
          <FilterMenu
            {...menuProps("industry")}
            label="Industry"
            plural="industries"
            allLabel="All industries"
            options={industryOptions}
            selected={state.industry}
            hrefFor={(industry) => href({ industry, letter: "" })}
            onFollow={follow}
          />
          <FilterMenu
            {...menuProps("use")}
            label="Used for"
            labelOnPhones
            plural="products"
            allLabel="All products"
            allLabelOnPhones="All"
            placeholder="Search products, e.g. shampoo"
            popular={8}
            options={productTypes}
            selected={state.use}
            selectedLabel={state.use ? productType : undefined}
            hrefFor={(use) => href({ use, letter: "" })}
            onFollow={follow}
          />
          <LetterMenu
            {...menuProps("letter")}
            current={state.letter}
            available={result.letters}
            hrefFor={(letter) => href({ letter })}
            onFollow={follow}
          />
          <SortMenu
            {...menuProps("sort")}
            value={sortLabel}
            options={sortOptions}
            current={sort}
            hrefFor={(id) => href({ sort: id })}
            onFollow={follow}
          />
        </div>

        <div className="mt-2.5 flex items-center gap-3.5 border-t border-hairline pt-2.5 max-md:hidden">
          <span
            aria-hidden="true"
            className="shrink-0 self-start pt-1.5 text-[11.5px] font-bold tracking-[0.14em] whitespace-nowrap text-ink-subtle"
          >
            A–Z
          </span>
          <nav aria-label="Browse ingredients A to Z">
            <ul className="flex flex-wrap gap-0.5">
              {["", ...LETTERS].map((letter) => (
                <li key={letter}>
                  <LetterLink
                    letter={letter}
                    current={letter === state.letter}
                    available={!letter || result.letters.has(letter)}
                    href={href({ letter })}
                    onFollow={follow}
                  />
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <div className={cn("w-full pt-5 lg:pt-[26px]", LIST_MARGIN)}>
        {/* Phones: the catalogue photo between the filters and the list. */}
        <div className="relative mb-4 h-[92px] overflow-hidden rounded-[14px] md:hidden">
          <Image
            src="/images/catalogue/band.webp"
            alt=""
            fill
            sizes="(min-width: 48rem) 1px, 100vw"
            className="origin-[85%_54%] scale-[1.6] object-cover object-[85%_54%]"
          />
        </div>
        <div
          ref={listTop}
          tabIndex={-1}
          className="mb-3.5 flex scroll-mt-20 flex-wrap items-center justify-between gap-x-4 gap-y-2.5 outline-none lg:min-h-8 lg:scroll-mt-28"
        >
          <div className="contents lg:flex lg:flex-wrap lg:items-center lg:gap-2.5">
            <p aria-live="polite" className="text-sm font-medium text-ink-muted lg:text-[14.5px]">
              {result.total === 0
                ? "No ingredients found"
                : result.pageCount > 1
                  ? `Showing ${firstShown}–${firstShown + result.rows.length - 1} of ${pluralize(result.total, "ingredient")}`
                  : `Showing ${pluralize(result.total, "ingredient")}`}
            </p>
            {(chips.length > 0 || segmentId) && (
              <ul
                aria-label="Filters in use"
                className="flex flex-wrap items-center gap-2 max-lg:order-last max-lg:w-full lg:gap-2.5"
              >
                {segmentId && (
                  <li>
                    <Link href={categoryHref("")} className={chipClass}>
                      <ChipText label={labels.get(segmentId)!} />
                    </Link>
                  </li>
                )}
                {chips.map((chip) => (
                  <li key={chip.label}>
                    <a href={chip.href} onClick={removeFilter} className={chipClass}>
                      <ChipText label={chip.label} />
                    </a>
                  </li>
                ))}
                {chips.length > 0 && (
                  <li>
                    <a
                      href={clearHref}
                      onClick={removeFilter}
                      className="py-1 text-[13px] font-semibold text-teal-text underline hover:text-primary"
                    >
                      Clear all
                    </a>
                  </li>
                )}
              </ul>
            )}
          </div>
          {added > 0 && (
            <p className="text-[12.5px] font-semibold text-teal-text lg:hidden">
              {added} in your enquiry list
            </p>
          )}
          {result.total > PAGE_SIZES[0] && (
            <div className="flex items-center justify-between gap-x-5 gap-y-2.5 max-md:order-last max-md:w-full md:ml-auto">
              {added > 0 && (
                <p className="text-[13px] font-medium text-ink-subtle max-lg:hidden">
                  {added} in your enquiry list
                </p>
              )}
              <PageSizeSelect
                value={state.show}
                onChange={(show) => window.history.pushState(null, "", href({ show }))}
              />
              {result.pageCount > 1 && (
                <Pagination
                  compact
                  page={result.page}
                  pageCount={result.pageCount}
                  hrefFor={(page) => href({ page })}
                  onFollow={follow}
                />
              )}
            </div>
          )}
        </div>

        {result.total === 0 ? (
          <NoMatch query={state.q} clearHref={clearHref} onClear={removeFilter} />
        ) : (
          <CatalogueCards rows={result.rows} labels={labels} />
        )}

        {result.pageCount > 1 && (
          <div className="md:mt-5 md:flex md:items-center md:justify-center md:gap-4">
            <div className="max-md:hidden">
              <PageSizeSelect
                value={state.show}
                onChange={(show) => window.history.pushState(null, "", href({ show }))}
              />
            </div>
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              hrefFor={(page) => href({ page })}
              onFollow={followToTop}
            />
          </div>
        )}
        <p className="mt-5 text-[12.5px] font-medium text-ink-subtle">
          All ingredients available from 1 kg for feasible ingredients. Where a detail shows “–”, we
          confirm it with your quotation.
        </p>
      </div>
    </>
  );
}

function PageSizeSelect({
  value,
  onChange,
}: {
  value: PageSize;
  onChange: (value: PageSize) => void;
}) {
  return (
    <label className="relative flex items-center gap-2 text-[13px] font-medium text-ink-subtle">
      Show
      <select
        aria-label="Ingredients per page"
        value={value}
        onChange={(event) => onChange(Number(event.target.value) as PageSize)}
        className="h-11 cursor-pointer appearance-none rounded-xl border border-divider bg-canvas pr-8 pl-3 text-base font-semibold text-primary transition-colors hover:border-accent md:h-9 md:rounded-[10px] md:text-[13.5px]"
      >
        {PAGE_SIZES.map((size) => (
          <option key={size}>{size}</option>
        ))}
      </select>
      <Icon
        name="chevron-down"
        strokeWidth={2.4}
        className="pointer-events-none absolute right-3 size-3"
      />
    </label>
  );
}

const chipClass =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-cyan-edge bg-ice pr-2.5 pl-3 text-[13px] font-semibold text-primary transition-colors hover:border-accent lg:h-[30px]";

function ChipText({ label }: { label: string }) {
  return (
    <>
      <span className="sr-only">Remove filter </span>
      {label}
      <Icon name="close" strokeWidth={2.4} className="size-2.5 text-teal" />
    </>
  );
}

function NoMatch({
  query,
  clearHref,
  onClear,
}: {
  query: string;
  clearHref: string;
  onClear: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <div className="rounded-[14px] border border-line px-4 py-10 text-center text-[14.5px] text-ink-muted lg:text-[15px]">
      <p>No ingredients match {query ? `“${query}”` : "these filters"}.</p>
      <p className="mt-1.5">
        <a
          href={clearHref}
          onClick={onClear}
          className="font-bold text-teal-text underline hover:text-primary"
        >
          Clear filters
        </a>{" "}
        or{" "}
        <Link
          href={query ? `${enquiryLink.href}?q=${encodeURIComponent(query)}` : enquiryLink.href}
          className="font-bold text-teal-text underline hover:text-primary"
        >
          ask us for it
        </Link>
        .
      </p>
    </div>
  );
}
