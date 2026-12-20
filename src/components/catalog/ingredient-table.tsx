import Link from "next/link";
import { AddToEnquiry } from "@/components/enquiry/add-to-enquiry";
import { productHref } from "@/lib/catalog/links";
import type { ListingRow } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils";

const COLUMNS = "md:grid md:grid-cols-[1.2fr_1.7fr_0.8fr_120px] md:gap-4";

/**
 * A short list of ingredients: a table from `md`, stacked rows on phones. The catalogue
 * shows cards instead.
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
      className="max-md:border-t max-md:border-line md:overflow-hidden md:rounded-[14px] md:border md:border-line"
    >
      <div role="rowgroup" className="max-md:sr-only">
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
              "flex items-center gap-3 border-b border-hairline py-[11px] transition-colors last:border-b-0 md:min-h-12 md:px-4 md:py-1.5 md:hover:bg-frost/60",
            )}
          >
            <div className="min-w-0 flex-1 md:contents">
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
                  "block text-[13px] leading-[1.4] break-words text-ink-muted italic md:text-sm",
                  !row.inci && "max-md:hidden",
                )}
              >
                {row.inci ?? <Missing />}
              </span>
              <span
                role="cell"
                className="text-[11.5px] font-medium text-ink-subtle tabular-nums md:text-[13.5px] md:text-ink-soft"
              >
                <span aria-hidden="true" className="md:hidden">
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
