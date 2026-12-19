import { pageContent } from "@content/pages/pages";
import type { Metadata } from "next";
import Link from "next/link";
import { EnquiryBar } from "@/components/enquiry/enquiry-bar";
import { Icon } from "@/components/ui/icon";
import { SectionTitle } from "@/components/ui/section-heading";
import { Topo } from "@/components/ui/topo";
import { enquiryLink } from "@/config/navigation";
import { getCatalog, type Segment } from "@/lib/catalog";
import { CATALOGUE_PATH, segmentHref } from "@/lib/catalog/links";
import {
  applyListing,
  DEFAULT_PAGE_SIZE,
  listingHref,
  parseListingState,
  productTypeOptions,
} from "@/lib/catalog/listing";
import { toListingRow } from "@/lib/catalog/view-models";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { Breadcrumbs } from "./breadcrumbs";
import { CatalogueBrowser } from "./catalogue-browser";

const copy = pageContent.catalogue;

type SearchParams = Record<string, string | string[] | undefined>;

function listingRows(segment?: Segment) {
  const catalog = getCatalog();
  const products = segment ? catalog.getProductsInSegment(segment.id) : catalog.products;
  return products.map((product) => toListingRow(catalog, product));
}

/**
 * Metadata for any catalogue address. Each letter, page and industry list is its own page for
 * search engines; search results, product types and empty lists are kept out of the index.
 */
export function catalogueMetadata(searchParams: SearchParams, segment?: Segment): Metadata {
  const { industries, segments } = getCatalog();
  const industryIds = industries.map((industry) => industry.id);
  const params = new URLSearchParams(
    Object.entries(searchParams).flatMap(([name, value]) =>
      [value ?? []].flat().map((item): [string, string] => [name, item]),
    ),
  );
  const state = parseListingState(params, industryIds);
  const rows = listingRows(segment);
  const result = applyListing(rows, state, {
    industryIds,
    order: segments.map((s) => s.id),
  });

  const details = [
    ...industries.filter((i) => i.id === state.industry).map((i) => i.name),
    ...productTypeOptions(rows)
      .filter((use) => use.id === state.use)
      .map((use) => use.label),
    ...(state.letter ? [state.letter] : []),
    ...(result.page > 1 ? [`Page ${result.page}`] : []),
  ];
  const title = segment ? `${segment.label} in India, From 1 kg` : copy.seoTitle;
  return {
    ...pageMetadata({
      absoluteTitle: `${title}${details.length ? ` – ${details.join(", ")}` : ""} | Exinovia`,
      description: segment
        ? `${segment.description} From 1 kg for feasible ingredients.`
        : copy.seoDescription,
      // Sorting and the number per page do not make a different page.
      path: listingHref(segment ? segmentHref(segment) : CATALOGUE_PATH, {
        ...state,
        page: state.show === DEFAULT_PAGE_SIZE ? result.page : 1,
        show: undefined,
        sort: undefined,
      }),
    }),
    ...(state.q || state.use || state.show !== DEFAULT_PAGE_SIZE || result.total === 0
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

const HeadingRule = ({ className }: { className?: string }) => (
  <span aria-hidden="true" className={cn("h-0.5 w-[22px] bg-cyan-light lg:w-7", className)} />
);

/** The catalogue: all ingredients, or one category's. */
export function CataloguePage({ segment }: { segment?: Segment }) {
  const catalog = getCatalog();
  return (
    <>
      <CatalogueBrowser
        // A fresh browser per category, so nothing typed carries over unless it is in the address.
        key={segment?.id ?? "all"}
        headingId="catalogue-title"
        heading={
          <>
            <Breadcrumbs
              tone="dark"
              items={[
                { label: copy.title, href: CATALOGUE_PATH },
                ...(segment
                  ? [{ label: segment.listLabel ?? segment.label, href: segmentHref(segment) }]
                  : []),
              ]}
            />
            <div className="mt-3.5 lg:mt-1 lg:text-center">
              <h1
                id="catalogue-title"
                className="flex items-center gap-2.5 font-sans text-[11.5px] font-bold tracking-[0.18em] text-cyan-light uppercase lg:inline-flex lg:gap-3 lg:text-xs"
              >
                <HeadingRule />
                {segment ? (segment.listLabel ?? segment.label) : copy.title}
                <HeadingRule className="max-lg:hidden" />
              </h1>
              <p className="mt-2 max-w-[760px] text-[14.5px] leading-[1.55] text-white/80 lg:mx-auto lg:mt-2.5 lg:text-[15.5px] lg:leading-[1.6]">
                {segment?.description ?? copy.description} {copy.listHint}
              </p>
            </div>
          </>
        }
        rows={listingRows(segment)}
        segments={catalog.segments.map(({ id, label, listLabel, productCount }) => ({
          id,
          label: listLabel ?? label,
          count: productCount,
        }))}
        industries={catalog.industries.map(({ id, name }) => ({ id, name }))}
        segmentId={segment?.id}
      />
      <AskBand />
      <EnquiryBar />
    </>
  );
}

function AskBand() {
  const { ask } = copy;
  return (
    <section
      aria-labelledby="ask-title"
      className="on-navy relative mx-5 mt-10 overflow-hidden rounded-[28px] bg-navy-panel px-6 py-8 sm:mx-8 lg:mt-16 lg:rounded-[40px] lg:bg-navy-panel-wide lg:px-[72px] lg:py-12"
    >
      <Topo name="hero-panel" mobile="hero-panel-mobile" className="opacity-12" />
      <div className="relative lg:flex lg:items-center lg:justify-between lg:gap-10">
        <div>
          <SectionTitle
            id="ask-title"
            title={ask.title}
            accent={ask.accent}
            accentBreak="never"
            tone="dark"
            size="text-2xl leading-[1.2] lg:text-[2rem]"
          />
          <p className="mt-2.5 text-[15px] leading-[1.55] text-white/82 lg:text-base">{ask.body}</p>
        </div>
        <Link
          href={enquiryLink.href}
          className="mt-5 inline-flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-full bg-canvas px-[26px] text-[15.5px] font-bold text-primary transition-colors hover:bg-ice max-sm:w-full lg:mt-0"
        >
          {ask.action}
          <Icon name="arrow-right" strokeWidth={2} className="size-[15px]" />
        </Link>
      </div>
    </section>
  );
}
