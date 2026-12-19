import Link from "next/link";
import { AddToEnquiry } from "@/components/enquiry/add-to-enquiry";
import { productHref } from "@/lib/catalog/links";
import type { ListingRow } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils";

const COLUMNS = "lg:grid lg:grid-cols-[1.2fr_1.7fr_0.8fr_120px] lg:gap-4";

/**
 * A short list of ingredients: a table from `lg`, stacked rows on phones and tablets. The catalogue
 * has its own, fuller table (catalogue-table.tsx).
 */
export function IngredientTable({
  rows,
  label,
}: {
  rows: Pick<ListingRow, "slug" | "name" | "inci" | "cas" | "category">[];
  label: string;
}) {
  return (
    <div
      role="table"
      aria-label={label}
      className="max-lg:border-t max-lg:border-line lg:overflow-hidden lg:rounded-[14px] lg:border lg:border-line"
    >
      <div role="rowgroup" className="max-lg:sr-only">
        <div
          role="row"
          className={cn(
            COLUMNS,
            "h-11 items-center bg-surface px-4 text-[11.5px] font-bold tracking-[0.12em] text-ink-subtle uppercase",
          )}
        >
          <span role="columnheader">Ingredient</span>
          <span role="columnheader">INCI name</span>
          <span role="columnheader">CAS no.</span>
          <span role="columnheader" className="text-right">
            Enquiry
          </span>
        </div>
      </div>
      <div role="rowgroup">
        {rows.map((row) => (
          <div
            key={row.slug}
            role="row"
            className={cn(
              COLUMNS,
              "flex items-center gap-3 border-b border-hairline py-[11px] transition-colors last:border-b-0 lg:min-h-12 lg:px-4 lg:py-1.5 lg:hover:bg-frost/60",
            )}
          >
            <div className="min-w-0 flex-1 lg:contents">
              <span role="cell" className="block leading-[1.3]">
                <Link
                  href={productHref(row)}
                  prefetch={false}
                  className="text-[15px] font-semibold text-primary hover:text-teal-text hover:underline"
                >
                  {row.name}
                </Link>
              </span>
              <span
                role="cell"
                className={cn(
                  "block text-[13px] leading-[1.4] break-words text-ink-muted italic lg:text-sm",
                  !row.inci && "max-lg:hidden",
                )}
              >
                {row.inci ?? <Missing />}
              </span>
              <span
                role="cell"
                className="text-[11.5px] font-medium text-ink-subtle tabular-nums lg:text-[13.5px] lg:text-ink-soft"
              >
                <span aria-hidden="true" className="lg:hidden">
                  CAS{" "}
                </span>
                {row.cas ?? <Missing />}
              </span>
            </div>
            <span role="cell" className="flex justify-end">
              <AddToEnquiry slug={row.slug} name={row.name} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A detail that is not confirmed yet. */
export function Missing() {
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">confirmed with your quotation</span>
    </>
  );
}
