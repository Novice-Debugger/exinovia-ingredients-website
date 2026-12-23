import { articleCategories } from "@content/blog";
import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { Icon } from "@/components/ui/icon";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { BLOG_PATH, categoryIds, hubHref, type HubState } from "./articles";

const chip =
  "inline-flex h-10 shrink-0 items-center rounded-full text-sm font-semibold whitespace-nowrap transition-colors";

/** Navy band opening the hub: title, article search and the category chips. */
export function HubBand({ state }: { state: HubState }) {
  return (
    <section
      aria-labelledby="blogs-title"
      className="on-navy relative rounded-b-[28px] bg-[radial-gradient(120%_70%_at_50%_118%,rgb(33_168_193/0.95)_0%,rgb(33_168_193/0.6)_32%,rgb(33_168_193/0.2)_55%,rgb(33_168_193/0)_72%),linear-gradient(180deg,#204b8a_0%,#1f5190_55%,#1c5f98_100%)] px-5 pt-4 pb-6 text-white md:mx-8 md:rounded-b-[40px] md:bg-[radial-gradient(75%_95%_at_50%_118%,rgb(33_168_193/0.95)_0%,rgb(33_168_193/0.6)_32%,rgb(33_168_193/0.2)_55%,rgb(33_168_193/0)_72%),linear-gradient(180deg,#204b8a_0%,#1f5190_55%,#1c5f98_100%)] md:px-8 md:pt-[26px] md:pb-9 lg:px-12"
    >
      <div className="relative">
        <nav
          aria-label="Breadcrumb"
          className="text-[12.5px] font-medium text-white/80 md:text-[13.5px]"
        >
          <ol className="flex flex-wrap items-center">
            <li>
              <Link href="/" className="hover:text-white">
                Home
              </Link>
              <span aria-hidden="true" className="mx-1.5">
                /
              </span>
            </li>
            <li>
              <span aria-current="page" className="font-semibold text-white">
                Blogs &amp; Articles
              </span>
            </li>
          </ol>
        </nav>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${siteConfig.url}/` },
              {
                "@type": "ListItem",
                position: 2,
                name: "Blogs & Articles",
                item: `${siteConfig.url}${BLOG_PATH}`,
              },
            ],
          }}
        />

        <div className="md:mt-2.5 md:text-center">
          <p className="items-center gap-2.5 text-xs font-bold tracking-[0.16em] text-cyan-light uppercase max-md:hidden md:inline-flex">
            <span aria-hidden="true" className="h-0.5 w-6 bg-cyan-light" />
            Blogs &amp; Articles
          </p>
          <h1
            id="blogs-title"
            className="mt-3 font-display text-[27px] leading-[1.15] font-bold tracking-[-0.02em] text-white md:mt-3.5 md:text-[35px] md:leading-[1.12] lg:text-[44px]"
          >
            Ingredient insights for <br className="md:hidden" />
            <span className="font-accent font-light text-cyan-light italic">
              formulators &amp; brands
            </span>
          </h1>
          <p className="mt-2.5 text-[15px] leading-[1.55] text-white/80 md:hidden">
            Formulating, buying and specifying cosmetic, herbal and nutraceutical ingredients.
          </p>
          <p className="mx-auto mt-3.5 max-w-[700px] text-[16.5px] leading-[1.6] text-white/80 max-md:hidden">
            Easy-to-read articles on cosmetic, herbal and nutraceutical ingredients: what they are,
            how they are commonly used and what to check when you buy them.
          </p>

          <form
            role="search"
            action={BLOG_PATH}
            className="on-white mt-4 flex items-center gap-3 rounded-[14px] bg-canvas p-1.5 pl-2 text-left shadow-float focus-within:ring-2 focus-within:ring-cyan-light md:mx-auto md:mt-[22px] md:max-w-[668px] md:rounded-2xl md:p-2 md:pl-5"
          >
            {state.category && <input type="hidden" name="category" value={state.category} />}
            {state.ingredient && <input type="hidden" name="ingredient" value={state.ingredient} />}
            {/* Phones: the magnifier is the search button. */}
            <button
              type="submit"
              aria-label="Search"
              className="flex size-10 shrink-0 items-center justify-center rounded-[10px] text-primary md:hidden"
            >
              <Icon name="search" strokeWidth={1.75} className="size-5" />
            </button>
            <Icon
              name="search"
              strokeWidth={1.75}
              className="size-5 shrink-0 text-primary max-md:hidden"
            />
            <span className="relative min-w-0 flex-1">
              <input
                type="search"
                name="q"
                defaultValue={state.q}
                maxLength={100}
                enterKeyHint="search"
                aria-label="Search articles by topic or ingredient"
                placeholder="Search articles"
                className="peer h-10 w-full bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle md:h-[46px] md:placeholder:text-transparent"
              />
              {/* Wider screens have room for the full hint. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden items-center text-base text-ink-subtle md:peer-placeholder-shown:flex"
              >
                Search articles by topic or ingredient
              </span>
            </span>
            <button
              type="submit"
              className="h-[46px] shrink-0 rounded-xl bg-primary px-[22px] text-[15px] font-semibold text-white transition-colors hover:bg-primary-hover max-md:hidden"
            >
              Search
            </button>
          </form>

          <nav aria-label="Article categories" className="mt-4 md:mt-5">
            <ul className="-mr-5 flex [scrollbar-width:none] gap-2 overflow-x-auto pr-5 md:mr-0 md:flex-wrap md:justify-center md:overflow-visible md:pr-0 [&::-webkit-scrollbar]:hidden">
              {[undefined, ...categoryIds].map((category) => {
                const active = state.category === category;
                return (
                  <li key={category ?? "all"} className="shrink-0">
                    <Link
                      href={hubHref({ ...state, category, show: undefined })}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        chip,
                        // Inactive chips are white; the current one is navy with a white
                        // outline so it stands out on the band.
                        active
                          ? "border-2 border-white bg-primary px-[15px] text-white"
                          : "border border-divider bg-canvas px-4 text-primary hover:border-cyan-edge hover:bg-frost",
                      )}
                    >
                      {category ? articleCategories[category] : "All articles"}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}
