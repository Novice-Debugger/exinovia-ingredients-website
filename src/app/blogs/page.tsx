import { articles, type Article } from "@content/blog";
import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard, ArticleRow, FeaturedCard } from "@/components/blog/article-card";
import {
  BLOG_PATH,
  categoryLabel,
  filterArticles,
  hubHref,
  ingredientIndex,
  isFiltered,
  PAGE_SIZE,
  parseHubState,
  type HubState,
} from "@/components/blog/articles";
import { HubBand } from "@/components/blog/hub-band";
import { SourceCta } from "@/components/blog/source-cta";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import { getCatalog } from "@/lib/catalog";
import { productHref } from "@/lib/catalog/links";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

// The list depends on the address (category, ingredient, search, "Load more"), so the server
// renders it whole for each request: shared links and search engines get the right list.
export const instant = false;

type Props = PageProps<"/blogs">;

const DESCRIPTION =
  "Easy-to-read articles on cosmetic, herbal and nutraceutical ingredients: what they are, how they are commonly used and what to check when you buy them.";

/** What the list shows, for the heading and the page title. */
function listTitle(state: HubState) {
  const ingredient = state.ingredient && getCatalog().getProduct(state.ingredient)?.name;
  const parts = [
    state.category && categoryLabel(state.category),
    ingredient && `Articles about ${ingredient}`,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const state = parseHubState(await searchParams);
  const title = listTitle(state);
  const total = filterArticles(state).length;
  return {
    ...pageMetadata({
      title: title ? `${title} | Blogs & Articles` : "Blogs & Articles",
      description: DESCRIPTION,
      // Searches and "Load more" do not make a different page.
      path: hubHref({ category: state.category, ingredient: state.ingredient }),
    }),
    ...(state.q || state.show !== PAGE_SIZE || total === 0
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

export default async function BlogsPage({ searchParams }: Props) {
  const state = parseHubState(await searchParams);
  const filtered = isFiltered(state);
  const [featured, ...rest] = articles;
  const popular = rest.slice(0, 3);
  // Without filters the newest article is featured above the list, and from tablet up the
  // "Popular this month" articles sit beside it, so the list skips them there. Phones have
  // no Popular column, so they keep them at the top of the list.
  const list = filtered ? filterArticles(state) : rest;
  const skip = filtered ? 0 : popular.length;

  return (
    <>
      <HubBand state={state} />

      <Container size="wide">
        {!filtered && featured && (
          <section
            aria-label="Featured"
            className="motion-rise pt-5 md:pt-10 lg:grid lg:grid-cols-[1.35fr_1fr] lg:gap-5 lg:pt-10"
          >
            <FeaturedCard article={featured} />
            <div className="max-md:hidden md:mt-6 lg:mt-0">
              <h2 className="text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">
                Popular this month
              </h2>
              <ul className="mt-3.5 flex flex-col gap-3.5">
                {popular.map((article) => (
                  <li key={article.slug}>
                    <ArticleRow article={article} />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <ArticleList state={state} list={list} skip={skip} />
      </Container>

      <ByIngredient active={state.ingredient} />
      <SourceCta />
    </>
  );
}

function ArticleList({
  state,
  list,
  skip,
}: {
  state: HubState;
  list: Article[];
  /** Leading articles hidden from tablet up (they are in "Popular this month"). */
  skip: number;
}) {
  // Phones show list[0, show); tablet and desktop show list[skip, skip + show).
  const shown = list.slice(0, skip + state.show);
  const wideTotal = Math.max(list.length - skip, 0);
  const wideShown = Math.min(state.show, wideTotal);
  const moreOnPhones = state.show < list.length;
  const moreOnWide = state.show < wideTotal;
  const title = state.q ? `Results for “${state.q}”` : (listTitle(state) ?? "Latest articles");
  const source = state.ingredient && getCatalog().getProduct(state.ingredient);
  return (
    <section aria-labelledby="latest-title" className="motion-rise pt-9 md:pt-14" id="articles">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="latest-title"
          className="text-[21px] font-bold text-primary md:text-[26px] lg:text-[28px]"
        >
          {title}
        </h2>
        {wideTotal > 0 && (
          <p className="text-sm font-medium text-ink-subtle max-md:hidden">
            Showing {wideShown} of {wideTotal}
          </p>
        )}
      </div>
      {state.q && (state.category || state.ingredient) && (
        <p className="mt-1.5 text-sm text-ink-muted">In {listTitle(state)}</p>
      )}
      {source && (
        <Link
          href={productHref(source)}
          className="mt-2 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-teal-text hover:text-primary"
        >
          Source {source.name} from the catalogue
          <Icon name="arrow-right" strokeWidth={2} className="size-3.5" />
        </Link>
      )}

      {list.length === 0 ? (
        <div className="mt-5 rounded-[20px] border border-line bg-surface p-6 md:p-8">
          <p className="text-lg font-bold text-primary">No articles match this search yet</p>
          <p className="mt-1.5 text-[15px] text-ink-muted">
            Try another word, or browse all articles. You can also search the catalogue for the
            ingredient itself.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href={BLOG_PATH}
              className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-[15px] font-semibold text-white hover:bg-primary-hover"
            >
              All articles
            </Link>
            <Link
              href={`/ingredients${state.q ? `?q=${encodeURIComponent(state.q)}` : ""}`}
              className="inline-flex h-11 items-center rounded-full border-[1.5px] border-line-strong px-5 text-[15px] font-semibold text-primary hover:bg-frost"
            >
              Search the catalogue
            </Link>
          </div>
        </div>
      ) : (
        <ul className="motion-stagger mt-3.5 grid gap-3 md:mt-5 md:grid-cols-3 md:gap-3 lg:gap-4">
          {shown.map((article, index) => (
            <li
              key={article.slug}
              className={cn(
                "flex flex-col *:flex-1",
                index < skip && "md:hidden",
                index >= state.show && "max-md:hidden",
              )}
            >
              <ArticleCard article={article} responsive />
            </li>
          ))}
        </ul>
      )}

      {(moreOnPhones || moreOnWide) && (
        <div
          className={cn(
            "mt-4 flex justify-center md:mt-[26px]",
            !moreOnPhones && "max-md:hidden",
            !moreOnWide && "md:hidden",
          )}
        >
          <Link
            href={`${hubHref({ ...state, show: state.show + PAGE_SIZE })}#articles`}
            scroll={false}
            className="flex h-12 items-center justify-center rounded-[14px] border-[1.5px] border-line-strong px-[26px] text-[15px] font-semibold text-primary transition-colors hover:border-primary hover:bg-frost max-md:w-full md:rounded-full"
          >
            Load more articles
          </Link>
        </div>
      )}
    </section>
  );
}

function ByIngredient({ active }: { active?: string }) {
  // The eight most-covered ingredients, and the one being shown.
  const index = ingredientIndex().filter(
    (entry, position) => position < 8 || entry.product.slug === active,
  );
  return (
    <section
      aria-labelledby="by-ingredient-title"
      className="motion-rise relative mt-12 overflow-hidden px-5 md:mx-8 md:mt-14 md:rounded-[32px] md:bg-surface md:px-8 md:py-9 lg:px-10"
    >
      <Topo name="faq-card" className="opacity-60 max-md:hidden" />
      <div className="relative">
        <h2 id="by-ingredient-title" className="text-[21px] font-bold text-primary md:text-[24px]">
          Articles by ingredient
        </h2>
        <p className="mt-1.5 text-[15px] text-ink-muted max-md:hidden">
          Find articles about a specific ingredient, then source it from the catalogue.
        </p>
        <ul className="mt-3.5 flex flex-wrap gap-2.5 md:mt-[18px]">
          {index.map(({ product, count }) => {
            const current = product.slug === active;
            return (
              <li key={product.slug}>
                <Link
                  href={`${hubHref({ ingredient: product.slug })}#articles`}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors",
                    current
                      ? "border-primary bg-primary text-white"
                      : "border-line bg-canvas text-primary hover:border-cyan-edge",
                  )}
                >
                  {product.name}
                  <span
                    className={cn(
                      "min-w-[22px] rounded-full px-1.5 text-center text-[11.5px] leading-5 font-bold",
                      current ? "bg-white/20 text-white" : "bg-haze text-primary",
                    )}
                  >
                    <span className="sr-only">(</span>
                    {count}
                    <span className="sr-only"> {count === 1 ? "article" : "articles"})</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
