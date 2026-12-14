"use client";

import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { controlStyles } from "@/components/ui/form-controls";
import type { ListingColumn, ListingFacet, ListingRow } from "@/lib/catalog/view-models";
import { normalize } from "@/lib/catalog/search";
import { cn } from "@/lib/utils";

const MAX_OPTION_CHIPS = 3;

function OptionChips({ values }: { values?: string[] }) {
  if (!values?.length) return null;
  const shown = values.slice(0, MAX_OPTION_CHIPS);
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {shown.map((value) => (
        <span
          key={value}
          className="rounded bg-surface-strong px-1.5 py-0.5 text-[11px] font-medium text-ink-muted"
        >
          {value}
        </span>
      ))}
      {values.length > shown.length && (
        <span className="px-1 py-0.5 text-[11px] text-ink-subtle">
          +{values.length - shown.length} more
        </span>
      )}
    </div>
  );
}

/**
 * Searchable, filterable list of a segment's ingredients. Filters come from the data
 * (`ListingFacet`); clearing them restores the full list (Blueprint WS05 search rules).
 */
export function IngredientList({
  rows,
  columns,
  facets = [],
  label,
}: {
  rows: ListingRow[];
  columns: ListingColumn[];
  facets?: ListingFacet[];
  /** What is being listed, e.g. "Herbal Extracts" (used in the search box label). */
  label: string;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Record<string, string>>({});
  const deferred = useDeferredValue(query);
  const filtersActive = Object.values(selected).some(Boolean);

  const haystacks = useMemo(
    () =>
      rows.map((row) =>
        normalize([row.name, ...row.aka, ...Object.values(row.values), ...row.keywords].join(" ")),
      ),
    [rows],
  );
  const visible = useMemo(() => {
    const tokens = normalize(deferred).split(" ").filter(Boolean);
    return rows.filter(
      (row, i) =>
        tokens.every((t) => haystacks[i]!.includes(t)) &&
        Object.entries(selected).every(([key, value]) => !value || row.values[key] === value),
    );
  }, [deferred, rows, haystacks, selected]);

  const clearAll = () => {
    setQuery("");
    setSelected({});
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${label.toLowerCase()}…`}
            aria-label={`Search ${label}`}
            className={controlStyles(false, "h-11 w-full pl-9")}
          />
        </div>
        {facets.map((facet) => (
          <label key={facet.key} className="grid gap-1 text-xs font-semibold text-ink-muted">
            {facet.label}
            <select
              value={selected[facet.key] ?? ""}
              onChange={(e) => setSelected((s) => ({ ...s, [facet.key]: e.target.value }))}
              className={controlStyles(false, "h-11 min-w-44 text-sm font-normal text-ink")}
            >
              <option value="">All ({rows.length})</option>
              {facet.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.value} ({option.count})
                </option>
              ))}
            </select>
          </label>
        ))}
        {(filtersActive || query) && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex h-11 items-center gap-1 px-1 text-sm font-semibold text-primary hover:underline"
          >
            <X className="size-4" aria-hidden="true" /> Clear
          </button>
        )}
        <p className="text-sm text-ink-subtle sm:ml-auto sm:self-center" aria-live="polite">
          {visible.length === rows.length
            ? `${rows.length} ingredients`
            : `${visible.length} of ${rows.length} ingredients`}
        </p>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-8 text-center text-ink-muted">
          {query ? (
            <>No ingredients match &ldquo;{query}&rdquo;.</>
          ) : (
            "No ingredients match these filters."
          )}{" "}
          Looking for something beyond our catalogue?{" "}
          <Link
            href={query ? `/custom-sourcing?q=${encodeURIComponent(query)}` : "/custom-sourcing"}
            className="font-semibold text-primary underline"
          >
            Share your ingredient requirements
          </Link>
          .
        </p>
      ) : (
        <div className="overflow-hidden rounded-card border border-line">
          <table className="w-full text-sm">
            <thead className="hidden bg-surface text-left text-xs font-semibold tracking-wide text-ink-muted uppercase md:table-header-group">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Ingredient
                </th>
                {columns.map((column) => (
                  <th key={column.key} scope="col" className="hidden px-4 py-3 lg:table-cell">
                    {column.label}
                  </th>
                ))}
                <th scope="col" className="w-48 px-4 py-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visible.map((row) => (
                <tr
                  key={row.slug}
                  className="flex flex-wrap items-center gap-x-4 px-4 py-3 hover:bg-surface/60 md:table-row md:p-0"
                >
                  <td className="min-w-0 flex-1 md:px-4 md:py-3">
                    <Link
                      href={`/products/${row.slug}`}
                      className="font-semibold text-ink hover:text-primary"
                    >
                      {row.name}
                    </Link>
                    {row.aka.length > 0 && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-ink-subtle">
                        {row.aka.slice(0, 3).join(" · ")}
                      </p>
                    )}
                    <OptionChips values={row.optionValues} />
                    {columns.length > 0 && (
                      <dl className="mt-1.5 grid gap-0.5 text-xs text-ink-muted lg:hidden">
                        {columns.map((column) =>
                          row.values[column.key] ? (
                            <div key={column.key} className="flex gap-1">
                              <dt className="text-ink-subtle">{column.label}:</dt>
                              <dd className={cn(column.italic && "italic")}>
                                {row.values[column.key]}
                              </dd>
                            </div>
                          ) : null,
                        )}
                      </dl>
                    )}
                  </td>
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={cn(
                        "hidden px-4 py-3 text-ink-muted lg:table-cell",
                        column.italic && "italic",
                      )}
                    >
                      {row.values[column.key] || "-"}
                    </td>
                  ))}
                  <td className="md:px-4 md:py-3 md:text-right">
                    <Link
                      href={`/products/${row.slug}#enquire`}
                      className="inline-flex h-9 items-center gap-1 rounded-control border border-primary/25 px-3 text-sm font-semibold whitespace-nowrap text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      Request a Quotation <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
