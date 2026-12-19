import Link from "next/link";
import { AddToEnquiry } from "@/components/enquiry/add-to-enquiry";
import { productHref } from "@/lib/catalog/links";
import type { ListingRow } from "@/lib/catalog/listing";
import { cn } from "@/lib/utils";
import { Missing } from "./ingredient-table";

const COLUMNS =
  "lg:grid-cols-[1.25fr_1.4fr_1.05fr_0.85fr_1.8fr_104px] lg:gap-3 xl:grid-cols-[1.25fr_1.55fr_1.05fr_0.75fr_2fr_112px] xl:gap-4";

/** The catalogue list: a table from `lg`, cards on phones and tablets. */
export function CatalogueTable({
  rows,
  labels,
  sort,
}: {
  rows: ListingRow[];
  /** Category names by id. */
  labels: Map<string, string>;
  /** Marks the name column as sorted. */
  sort?: string;
}) {
  return (
    <div
      role="table"
      aria-label="Ingredients"
      className="lg:overflow-hidden lg:rounded-[14px] lg:border lg:border-line"
    >
      <div role="rowgroup" className="max-lg:sr-only">
        <div
          role="row"
          className={cn(
            COLUMNS,
            "h-11 items-center border-b border-line bg-surface px-4 text-[11.5px] font-bold tracking-[0.12em] text-ink-subtle uppercase lg:grid",
          )}
        >
          <span
            role="columnheader"
            aria-sort={sort === "az" ? "ascending" : sort === "za" ? "descending" : undefined}
            className="text-primary"
          >
            Ingredient
          </span>
          <span role="columnheader">INCI name</span>
          <span role="columnheader">Category</span>
          <span role="columnheader">CAS no.</span>
          <span role="columnheader">Used for</span>
          <span role="columnheader" className="text-right">
            Enquiry
          </span>
        </div>
      </div>
      <div role="rowgroup" className="grid gap-2.5 md:grid-cols-2 lg:block">
        {rows.map((row) => (
          <div
            key={row.slug}
            role="row"
            className={cn(
              COLUMNS,
              // Cards: name and button side by side, then the details across the full width.
              "grid grid-cols-[minmax(0,1fr)_auto] content-start gap-x-2.5 border-line px-3.5 pt-3.5 pb-3 transition-colors max-lg:rounded-[14px] max-lg:border lg:min-h-[60px] lg:content-center lg:items-center lg:border-b lg:border-hairline lg:px-4 lg:py-2 lg:last:border-b-0 lg:hover:bg-frost/60",
            )}
          >
            <div className="min-w-0 lg:contents">
              <span role="cell" className="block leading-[1.3]">
                <Link
                  href={productHref(row)}
                  prefetch={false}
                  className="text-base leading-[1.3] font-bold text-primary hover:text-teal-text lg:text-[15px]"
                >
                  {row.name}
                </Link>
              </span>
              <span
                role="cell"
                className={cn(
                  "mt-0.5 block text-[13px] leading-[1.4] break-words text-ink-muted italic lg:mt-0 lg:text-sm",
                  !row.inci && "max-lg:hidden",
                )}
              >
                {row.inci ?? <Missing />}
              </span>
            </div>
            <div className="order-last col-span-full mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12.5px] font-medium text-ink-muted lg:contents">
              <span
                role="cell"
                className="max-lg:rounded-md max-lg:bg-haze max-lg:px-2 max-lg:py-0.5 max-lg:font-semibold max-lg:text-primary lg:text-sm"
              >
                {labels.get(row.category)}
              </span>
              <span role="cell" className="tabular-nums lg:text-sm">
                <span className="lg:hidden">CAS </span>
                {row.cas ?? <Missing />}
              </span>
              <span
                role="cell"
                title={row.uses?.join(", ")}
                className={cn(
                  "line-clamp-2 w-full text-[13px] leading-[1.45] font-normal lg:text-[13.5px]",
                  !row.uses?.length && "max-lg:hidden",
                )}
              >
                <b className="font-bold text-ink lg:hidden">Used for: </b>
                {row.uses?.length ? row.uses.join(", ") : <Missing />}
              </span>
            </div>
            <span role="cell" className="flex items-start justify-end lg:order-last">
              <AddToEnquiry slug={row.slug} name={row.name} pill />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
