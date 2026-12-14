"use client";

import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { controlStyles } from "@/components/ui/form-controls";
import type { ListingColumn, ListingRow } from "@/lib/catalog/view-models";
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

export function CategoryProductList({
  rows,
  columns,
  categoryName,
}: {
  rows: ListingRow[];
  columns: ListingColumn[];
  categoryName: string;
}) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  const haystacks = useMemo(
    () =>
      rows.map((row) => normalize([row.name, ...row.aka, ...Object.values(row.values)].join(" "))),
    [rows],
  );
  const visible = useMemo(() => {
    const tokens = normalize(deferred).split(" ").filter(Boolean);
    if (tokens.length === 0) return rows;
    return rows.filter((_, i) => tokens.every((t) => haystacks[i]!.includes(t)));
  }, [deferred, rows, haystacks]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Filter ${categoryName.toLowerCase()}…`}
            aria-label={`Filter ${categoryName}`}
            className={controlStyles(false, "h-11 w-full pl-9")}
          />
        </div>
        <p className="text-sm text-ink-subtle" aria-live="polite">
          {visible.length === rows.length
            ? `${rows.length} ingredients`
            : `${visible.length} of ${rows.length} ingredients`}
        </p>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-8 text-center text-ink-muted">
          No ingredients match &ldquo;{query}&rdquo;. Looking for something beyond our catalogue?{" "}
          <Link
            href={`/custom-sourcing?q=${encodeURIComponent(query)}`}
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
