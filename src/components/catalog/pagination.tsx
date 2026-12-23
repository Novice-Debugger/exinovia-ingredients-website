import type { MouseEvent, ReactNode } from "react";
import { pageNumbers } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils";

const box =
  "inline-flex h-11 items-center justify-center rounded-xl border text-sm font-semibold transition-colors md:h-9 md:rounded-[10px] md:text-[13.5px]";
const idle = "border-divider bg-canvas text-primary hover:border-accent hover:bg-ice";

/** Previous, page numbers and Next; phones show "Page 2 of 12" in place of the numbers. */
export function Pagination({
  page,
  pageCount,
  hrefFor,
  onFollow,
  compact = false,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
  onFollow: (event: MouseEvent<HTMLAnchorElement>) => void;
  /** Above the list: arrows without words. */
  compact?: boolean;
}) {
  const step = (to: number, rel: "prev" | "next", label: string, arrow: ReactNode) => {
    const size = compact ? "min-w-11 md:min-w-8 lg:min-w-9" : "px-4 md:px-3.5";
    const content = compact ? (
      <>
        <span aria-hidden="true">{arrow}</span>
        <span className="sr-only">{label} page</span>
      </>
    ) : rel === "prev" ? (
      <>
        {arrow} {label}
      </>
    ) : (
      <>
        {label} {arrow}
      </>
    );
    return to >= 1 && to <= pageCount ? (
      <a href={hrefFor(to)} rel={rel} onClick={onFollow} className={cn(box, size, idle)}>
        {content}
      </a>
    ) : (
      <span aria-hidden="true" className={cn(box, size, "border-divider text-ink-subtle/60")}>
        {content}
      </span>
    );
  };

  return (
    <nav
      aria-label={compact ? "Catalogue pages, above the list" : "Catalogue pages"}
      className={cn(
        "flex items-center gap-2 md:gap-1 lg:gap-1.5",
        !compact && "mt-[18px] justify-between md:mt-0 md:justify-center",
      )}
    >
      {step(page - 1, "prev", "Previous", "‹")}
      <span className="text-[13.5px] font-semibold text-ink-muted md:hidden">
        Page {page} of {pageCount}
      </span>
      {pageNumbers(page, pageCount).map((n, index) =>
        n === null ? (
          <span
            key={`gap-${index}`}
            aria-hidden="true"
            className="w-4 text-center text-[13.5px] text-ink-subtle max-md:hidden"
          >
            …
          </span>
        ) : (
          <a
            key={n}
            href={hrefFor(n)}
            onClick={onFollow}
            aria-current={n === page ? "page" : undefined}
            className={cn(
              "inline-flex h-9 min-w-9 items-center justify-center rounded-[10px] border px-1 text-[13.5px] font-bold transition-colors max-md:hidden",
              n === page ? "border-primary bg-primary text-white" : idle,
            )}
          >
            <span className="sr-only">Page </span>
            {n}
          </a>
        ),
      )}
      {step(page + 1, "next", "Next", "›")}
    </nav>
  );
}
