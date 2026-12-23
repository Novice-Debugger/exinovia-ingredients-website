import type { Article } from "@content/blog";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { articleHref, categoryLabel } from "./articles";

const cardBase =
  "group rounded-[18px] border border-line bg-canvas transition-colors hover:border-cyan-edge md:rounded-[20px]";
// Titles wrap naturally (not balanced like other headings), as in the design.
const titleStyle = "text-wrap transition-colors group-hover:text-teal-text";

function Meta({ article, className }: { article: Article; className?: string }) {
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-2.5 text-[13px] font-semibold text-ink-subtle",
        className,
      )}
    >
      {article.readMinutes} min read
      <span aria-hidden="true" className="size-[3px] rounded-full bg-ink-subtle" />
      <span className="text-teal-text">{article.topic}</span>
    </p>
  );
}

function Eyebrow({ article }: { article: Article }) {
  return (
    <p className="text-[11px] leading-[1.6] font-bold tracking-[0.06em] text-teal-text uppercase md:text-[11px]">
      {categoryLabel(article.category)} · {article.readMinutes} min read
    </p>
  );
}

function Badge({ article }: { article: Article }) {
  return (
    <span className="absolute bottom-3.5 left-4 z-[1] rounded-full bg-canvas px-2.5 py-1 text-[11.5px] font-bold text-accent-strong">
      {categoryLabel(article.category)}
    </span>
  );
}

/** The newest article, large, at the top of the hub. */
export function FeaturedCard({ article }: { article: Article }) {
  return (
    <Link
      href={articleHref(article)}
      className={cn(cardBase, "flex flex-col overflow-hidden shadow-tile")}
    >
      <div className="relative h-[170px] overflow-hidden bg-haze md:h-[260px]">
        <Image
          src={article.image}
          alt={article.imageAlt}
          fill
          preload
          sizes="(min-width: 64rem) 58vw, 100vw"
          className="object-cover"
        />
        <Badge article={article} />
      </div>
      <div className="flex flex-1 flex-col px-[18px] pt-[18px] pb-5 md:px-7 md:py-[26px]">
        <h2
          className={cn(
            "text-[19px] leading-[1.3] font-bold text-primary md:text-[26px]",
            titleStyle,
          )}
        >
          {article.title}
        </h2>
        <p className="mt-2 text-[14.5px] leading-[1.55] text-ink-muted md:text-base">
          {article.excerpt}
        </p>
        <Meta article={article} className="mt-auto pt-3.5" />
      </div>
    </Link>
  );
}

/** Square photo, category and title in one row: "Popular this month" and lists on phones. */
export function ArticleRow({
  article,
  as: Heading = "h3",
  className,
}: {
  article: Article;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <Link
      href={articleHref(article)}
      className={cn(
        cardBase,
        "grid grid-cols-[84px_minmax(0,1fr)] items-center gap-4 p-3 md:grid-cols-[96px_minmax(0,1fr)] lg:grid-cols-[120px_minmax(0,1fr)]",
        className,
      )}
    >
      <div className="relative aspect-square overflow-hidden rounded-xl bg-haze">
        <Image
          src={article.image}
          alt=""
          fill
          sizes="(min-width: 64rem) 120px, 96px"
          className="object-cover"
        />
      </div>
      <div className="min-w-0">
        <Eyebrow article={article} />
        <Heading
          className={cn(
            "mt-1 text-[15.5px] leading-[1.35] font-bold text-primary md:text-base",
            titleStyle,
          )}
        >
          {article.title}
        </Heading>
      </div>
    </Link>
  );
}

/**
 * An article in a list: a card with a photo from `md`, a compact row on phones (`responsive`), or
 * always a card.
 */
export function ArticleCard({
  article,
  responsive = false,
}: {
  article: Article;
  responsive?: boolean;
}) {
  return (
    <>
      {responsive && <ArticleRow article={article} className="md:hidden" />}
      <Link
        href={articleHref(article)}
        className={cn(
          cardBase,
          "flex flex-col overflow-hidden shadow-tile",
          responsive && "max-md:hidden",
        )}
      >
        <div className="relative h-[150px] overflow-hidden bg-haze md:h-[130px]">
          <Image
            src={article.image}
            alt=""
            fill
            sizes="(min-width: 64rem) 30vw, (min-width: 48rem) 33vw, 100vw"
            className="object-cover"
          />
          <Badge article={article} />
        </div>
        <div className="flex flex-1 flex-col px-5 pt-[18px] pb-5">
          <h3 className={cn("text-[17px] leading-[1.3] font-bold text-primary", titleStyle)}>
            {article.title}
          </h3>
          <p className="mt-2 text-sm leading-[1.55] text-ink-muted">{article.excerpt}</p>
          <Meta article={article} className="mt-auto pt-3.5" />
        </div>
      </Link>
    </>
  );
}
