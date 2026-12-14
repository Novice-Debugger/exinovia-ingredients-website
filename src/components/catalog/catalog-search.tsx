"use client";

import { microcopy } from "@content/microcopy";
import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { controlStyles } from "@/components/ui/form-controls";
import { createSearchIndex, searchProducts, type SearchDocument } from "@/lib/catalog/search";

/**
 * Search box + results for the ingredient portfolio page. While a query is active, the wrapper gets
 * `data-searching`, which the page uses (via CSS) to hide the category directory.
 */
export function CatalogSearch({
  documents,
  placeholder,
}: {
  documents: SearchDocument[];
  placeholder: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [syncedUrlQuery, setSyncedUrlQuery] = useState(urlQuery);
  // A search submitted from the header while already on this page changes ?q=; adopt it.
  if (urlQuery !== syncedUrlQuery) {
    setSyncedUrlQuery(urlQuery);
    if (urlQuery.trim() !== query.trim()) setQuery(urlQuery);
  }
  const deferred = useDeferredValue(query);
  const index = useMemo(() => createSearchIndex(documents), [documents]);
  const results = useMemo(() => searchProducts(index, deferred, { limit: 60 }), [index, deferred]);
  const searching = deferred.trim().length > 0;

  // Keep the URL shareable (?q=) without adding history entries on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = deferred.trim();
      if ((params.get("q") ?? "") === next) return;
      router.replace(next ? `${pathname}?q=${encodeURIComponent(next)}` : pathname, {
        scroll: false,
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [deferred, params, pathname, router]);

  return (
    <div data-searching={searching || undefined}>
      <SearchInput value={query} onChange={setQuery} placeholder={placeholder} />
      {searching && (
        <section aria-live="polite" aria-label="Search results" className="mt-8">
          <p className="mb-4 text-sm text-ink-muted">
            {results.length === 0
              ? `No ingredients found for “${deferred}”.`
              : `${results.length}${results.length === 60 ? "+" : ""} result${results.length === 1 ? "" : "s"} for “${deferred}”`}
          </p>
          {results.length > 0 ? (
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line">
              {results.map((doc) => (
                <li key={doc.slug}>
                  <Link
                    href={`/products/${doc.slug}`}
                    className="group flex items-center justify-between gap-4 px-4 py-3 hover:bg-surface"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink group-hover:text-primary">
                        {doc.name}
                      </span>
                      <span className="block truncate text-xs text-ink-subtle">
                        {doc.categoryName}
                        {doc.aka.length > 0 && ` · ${doc.aka.slice(0, 2).join(" · ")}`}
                      </span>
                    </span>
                    <ArrowRight
                      className="size-4 shrink-0 text-ink-subtle group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-card border border-dashed border-line p-6">
              <p className="font-semibold text-ink">{microcopy.noResultsTitle}</p>
              <p className="mt-1 text-sm text-ink-muted">
                Try a different spelling, an INCI or a botanical name. {microcopy.noResultsBody}
              </p>
              <Link
                href={`/custom-sourcing?q=${encodeURIComponent(deferred.trim())}`}
                className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                {microcopy.noResultsAction} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  disabled,
}: {
  value?: string;
  onChange?: (value: string) => void;
  placeholder: string;
  disabled?: boolean;
}) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-subtle"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        aria-label="Search the ingredient portfolio"
        className={controlStyles(false, "h-14 w-full rounded-full pl-12 text-base shadow-sm")}
      />
    </div>
  );
}
