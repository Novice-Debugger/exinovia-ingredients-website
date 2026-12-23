import { company } from "@content/company";
import { homeContent } from "@content/pages/home";
import Form from "next/form";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { CertBadge } from "@/components/ui/cert-badge";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { getCatalog, type Segment } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { cn } from "@/lib/utils";

const copy = homeContent.hero;

/**
 * The six places the category cards move through, clockwise (see `tile-step` in globals.css), and
 * the place each category starts at, in catalogue order.
 */
const PLACES = [
  [42, 34],
  [307, 96],
  [307, 314],
  [307, 532],
  [42, 470],
  [42, 252],
] as const;
const START_PLACE = [0, 1, 5, 2, 4, 3];
/** Seconds each card spends on one place, including the move to the next. */
const STEP = 3.2;

export function HomeHero() {
  const { segments } = getCatalog();

  return (
    // From `lg` the hero fills the screen below the header: the text column (zoomed by --s) on the
    // left and the blue panel of moving category cards (--panel wide, zoomed by --t) on the right.
    // Variables: `hero-scale` in globals.css.
    <div className="relative flex flex-col hero-scale lg:h-(--hero-h)">
      <Container size="wide" className="relative lg:flex lg:min-h-0 lg:flex-1">
        {/*
         * The column fills the hero's height and the width up to the panel (the reserve after it
         * keeps the panel and gap clear). The spacers hold the design's gaps and shrink towards
         * their minimum on shorter screens; the first and last also take any extra height.
         */}
        <div className="pt-[26px] md:pt-11 lg:flex lg:min-w-0 lg:flex-1 lg:[zoom:var(--s)] lg:flex-col lg:pt-0">
          <Spacer className="min-h-7 flex-[1_1_38px]" />
          <h1 className="flex items-center gap-2.5 font-sans text-[13px] leading-[1.3] font-semibold text-teal-text md:text-sm md:leading-[1.2] md:tracking-[0.02em]">
            <span aria-hidden="true" className="h-0.5 w-[22px] shrink-0 bg-accent md:w-6" />
            {copy.eyebrow}
          </h1>
          <Spacer className="min-h-5 flex-[0_1_35px]" />
          <p className="mt-[18px] font-display text-[clamp(28px,8.7vw,34px)] leading-[1.08] font-bold tracking-[-0.02em] whitespace-nowrap text-primary md:mt-6 md:text-[50px] md:leading-[1.06] lg:mt-0 lg:text-[64px] lg:leading-[1.05]">
            {copy.headline.map((line, index) => (
              <span key={line.accent}>
                {index > 0 && <br />}
                <span className="text-teal">{line.accent}</span> {line.rest}
              </span>
            ))}
          </p>
          <Spacer className="min-h-6 flex-[0_1_39px]" />
          <p className="mt-4 text-[15.5px] leading-[1.55] text-ink-muted md:mt-[22px] md:max-w-[560px] md:text-[17px] md:leading-[1.55] lg:mt-0 lg:max-w-[600px]">
            {copy.intro}
          </p>
          <Spacer className="min-h-7 flex-[0_1_58px]" />

          {/* Two search fields: the tablet and desktop one is larger, with a longer placeholder. */}
          <Form
            action="/ingredients"
            role="search"
            className="mt-[22px] flex h-14 items-center gap-2.5 rounded-[14px] border border-divider bg-canvas pr-1.5 pl-4 shadow-[0_18px_36px_-22px_rgb(12_30_60/0.45)] focus-within:border-accent md:hidden"
          >
            <Icon name="search" strokeWidth={2} className="size-[18px] shrink-0 text-ink-subtle" />
            <input
              type="search"
              name="q"
              enterKeyHint="search"
              aria-label="Search ingredients by name or INCI name"
              placeholder={copy.mobileSearchPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle"
            />
            <button
              type="submit"
              className="h-11 shrink-0 rounded-[11px] bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              {copy.searchButton}
            </button>
          </Form>
          <Form
            action="/ingredients"
            role="search"
            className="flex items-center gap-3 rounded-2xl bg-canvas py-2 pr-2 pl-[22px] shadow-float focus-within:ring-2 focus-within:ring-accent max-md:hidden md:mt-[26px] lg:mt-0 lg:-ml-3 lg:max-w-[612px]"
          >
            <Icon name="search" strokeWidth={1.75} className="size-[22px] shrink-0 text-primary" />
            <input
              type="search"
              name="q"
              enterKeyHint="search"
              aria-label="Search ingredients by name or INCI name"
              placeholder={copy.searchPlaceholder}
              className="h-[52px] min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-ink-subtle"
            />
            <button
              type="submit"
              className="h-[52px] shrink-0 rounded-[10px] bg-primary px-[26px] text-[15px] font-bold text-white transition-colors hover:bg-primary-hover lg:px-8"
            >
              {copy.searchButton}
            </button>
          </Form>
          <Spacer className="min-h-7 flex-[0_1_94px]" />

          <div className="mt-6 border-t border-line pt-4 md:mt-8 md:flex md:flex-wrap md:items-center md:justify-between md:gap-6 md:pt-[18px] lg:mt-0 lg:block lg:max-w-[700px]">
            <p className="text-sm leading-[1.55] text-ink-subtle md:text-[15px]">
              {copy.volume.before} <b className="text-teal-text">{copy.volume.highlight}</b>{" "}
              {copy.volume.after}
            </p>
            <ul className="mt-3.5 flex items-center gap-2 md:mt-0 md:gap-7 lg:mt-6">
              {company.certifications.map((cert, index) => (
                <li
                  key={cert.name}
                  className="flex flex-1 items-center gap-2.5 sm:flex-none md:gap-7"
                >
                  {index > 0 && (
                    <span aria-hidden="true" className="h-[34px] w-px bg-line md:h-11" />
                  )}
                  <span className="flex items-center gap-2 md:gap-3.5">
                    {/* Phones: a plain dashed seal; tablets and desktops: the full seal. */}
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-primary text-center font-display text-[9.5px] leading-[1.05] font-bold text-primary md:hidden"
                    >
                      {cert.seal[0]}
                      <br />
                      {cert.seal[1]}
                    </span>
                    <CertBadge lines={cert.seal} className="size-[60px] max-md:hidden" />
                    <span className="flex flex-col md:gap-0.5">
                      <span className="font-display text-[13px] leading-[1.25] font-bold text-primary md:text-[15px] md:leading-[1.2]">
                        {cert.name} {cert.status}
                      </span>
                      <span className="text-[11.5px] leading-[1.3] font-medium text-ink-muted md:text-[13px]">
                        {cert.description}
                      </span>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <Spacer className="min-h-6 flex-[1_1_46px]" />
        </div>
        <div
          aria-hidden="true"
          className="hidden shrink-0 lg:block lg:w-[calc(var(--panel)+var(--hero-gap)-var(--pad))]"
        />
      </Container>

      {/* Phones and tablets: the category cards in a still grid below the text. */}
      <section
        aria-label={copy.categoriesTitle}
        className="relative mt-7 overflow-hidden rounded-t-[28px] bg-hero-panel md:mx-8 md:mt-9 md:rounded-[32px] lg:hidden"
      >
        <PanelPhotos sizes="(min-width: 64rem) 1px, 100vw" />
        <ul
          role="list"
          className="relative grid grid-cols-2 gap-3 px-5 pt-[22px] pb-11 md:grid-cols-3 md:gap-4 md:px-7 md:pt-7"
        >
          {segments.map((segment) => (
            <li key={segment.id}>
              <Tile segment={segment} compact className="w-full" />
            </li>
          ))}
        </ul>
      </section>

      {/* Desktop: the category cards. They pause while the panel is hovered or focused. */}
      <div className="group/tiles absolute inset-y-0 right-0 hidden w-(--panel) flex-col items-center justify-center overflow-hidden rounded-bl-[48px] bg-hero-panel lg:flex">
        <PanelPhotos sizes="(min-width: 64rem) 42vw, 1px" />
        <div className="relative h-[776px] w-[596px] shrink-0 [zoom:var(--t)]">
          {segments.map((segment, index) => (
            <HeroTile key={segment.id} segment={segment} place={START_PLACE[index] ?? index} />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Photos behind the category cards: the first stays, the others fade in over it in turn
 * (`animate-panel-photo` in globals.css). Without motion preference only the first shows.
 */
function PanelPhotos({ sizes }: { sizes: string }) {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      {copy.panelImages.map((src, index) => (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          sizes={sizes}
          className={cn(
            "object-cover",
            index > 0 && "animate-panel-photo opacity-0",
            index === 2 && "[animation-delay:8s]",
          )}
        />
      ))}
    </div>
  );
}

/** A flexible vertical gap in the desktop text column (hidden on phones and tablets). */
function Spacer({ className }: { className: string }) {
  return <span aria-hidden="true" className={cn("hidden lg:block", className)} />;
}

function HeroTile({ segment, place }: { segment: Segment; place: number }) {
  const [x, y] = PLACES[place] ?? PLACES[0];
  return (
    <Tile
      segment={segment}
      eager
      style={{
        transform: `translate(${x}px, ${y}px)`,
        animationDelay: `${(-STEP * place).toFixed(1)}s`,
      }}
      className="absolute top-0 left-0 w-[245px] animate-tile-step will-change-transform group-focus-within/tiles:[animation-play-state:paused] group-hover/tiles:[animation-play-state:paused]"
    />
  );
}

/**
 * A category card: photo, name and "Explore". `compact` cards (the still grid) are smaller on
 * phones and match the panel cards from `md`.
 */
function Tile({
  segment,
  eager = false,
  compact = false,
  className,
  style,
}: {
  segment: Segment;
  eager?: boolean;
  compact?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Link
      href={segmentHref(segment)}
      style={style}
      className={cn(
        "flex flex-col overflow-hidden border border-line bg-canvas transition-shadow focus-visible:outline-white",
        compact
          ? "rounded-2xl shadow-[0_18px_32px_-24px_rgb(12_30_60/0.55)] md:h-[204px] md:rounded-[20px] md:shadow-[0_22px_40px_-28px_rgb(32_75_138/0.5)]"
          : "h-[204px] rounded-[20px] shadow-[0_22px_40px_-28px_rgb(32_75_138/0.5)] hover:shadow-[0_26px_44px_-22px_rgb(32_75_138/0.6)]",
        className,
      )}
    >
      <Image
        src={segment.image}
        alt={segment.imageAlt}
        width={490}
        height={224}
        sizes={compact ? "(min-width: 48rem) 30vw, 50vw" : "245px"}
        loading={eager ? "eager" : undefined}
        className={cn("w-full object-cover", compact ? "h-[74px] md:h-28" : "h-28")}
      />
      <span
        className={cn(
          "flex flex-col",
          compact
            ? "gap-[3px] px-3 pt-2.5 pb-3 md:gap-1.5 md:px-[18px] md:py-3.5"
            : "gap-1.5 px-[18px] py-3.5",
        )}
      >
        {/* The card text stays readable when a short screen shrinks the cards. */}
        <span
          className={cn(
            "font-display font-bold text-primary",
            compact
              ? "text-[14.5px] leading-[1.2] md:text-[17px] md:leading-[1.4]"
              : "text-[max(17px,13px/var(--t,1))] leading-[1.4]",
          )}
        >
          {segment.shortLabel}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 font-semibold text-teal-text",
            compact
              ? "text-xs md:text-[13px] md:leading-[1.4]"
              : "text-[max(13px,11px/var(--t,1))] leading-[1.4]",
          )}
        >
          {copy.tileAction} <Icon name="arrow-right" strokeWidth={1.75} className="size-[13px]" />
        </span>
      </span>
    </Link>
  );
}
