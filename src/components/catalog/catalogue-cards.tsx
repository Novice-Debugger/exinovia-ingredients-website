import Link from "next/link";
import { AddToEnquiry } from "@/components/enquiry/add-to-enquiry";
import { productHref } from "@/lib/catalog/links";
import type { ListingRow } from "@/lib/catalog/listing";
import { PouchImage } from "./pouch-image";

/** The catalogue list: photo cards, two across on phones, three on tablets and four from `lg`. */
export function CatalogueCards({
  rows,
  labels,
}: {
  rows: ListingRow[];
  /** Category names by id. */
  labels: Map<string, string>;
}) {
  return (
    <ul
      aria-label="Ingredients"
      className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:gap-6"
    >
      {rows.map((row) => (
        <li key={row.slug}>
          <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-[14px] border border-line bg-canvas shadow-[0_14px_28px_-24px_rgb(23_64_111/0.45)] md:rounded-[18px] md:shadow-[0_18px_36px_-30px_rgb(23_64_111/0.45)]">
            <PouchImage
              name={row.name}
              sizes="(min-width: 64rem) 25vw, (min-width: 48rem) 33vw, 50vw"
              className="h-[130px] md:h-[170px] lg:h-[230px]"
            />
            <div className="flex flex-1 flex-col gap-1.5 px-2.5 pt-2.5 pb-3 md:gap-2 md:px-[18px] md:pt-4 md:pb-[18px]">
              <span className="line-clamp-1 max-w-full self-start rounded-full bg-[#e6f4f7] px-2 py-[3px] text-[10px] leading-[1.3] font-bold text-[#147a8d] md:px-2.5 md:py-1 md:text-[11.5px]">
                {labels.get(row.category)}
              </span>
              <div>
                <h3 className="line-clamp-2 font-display text-sm leading-[1.25] font-bold text-primary md:line-clamp-none md:text-[17px]">
                  <Link href={productHref(row)} prefetch={false} className="hover:text-teal-text">
                    {row.name}
                  </Link>
                </h3>
                {row.inci && (
                  <p className="mt-0.5 line-clamp-1 text-[11.5px] leading-[1.35] text-[#4b5565] italic md:mt-[3px] md:line-clamp-none md:text-[13px] md:leading-[1.4]">
                    {row.inci}
                  </p>
                )}
              </div>
              {row.cas && (
                <p className="text-[11px] font-medium text-ink-subtle tabular-nums md:text-[12.5px]">
                  CAS {row.cas}
                </p>
              )}
              {row.uses?.length ? (
                <p
                  title={row.uses.join(", ")}
                  className="line-clamp-2 text-[11.5px] leading-[1.4] text-[#4b5565] md:text-[13px] md:leading-normal"
                >
                  <b className="font-semibold text-ink-soft">Used for:</b> {row.uses.join(", ")}
                </p>
              ) : null}
              <div className="mt-auto pt-1 md:pt-1.5">
                <AddToEnquiry slug={row.slug} name={row.name} block />
              </div>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
