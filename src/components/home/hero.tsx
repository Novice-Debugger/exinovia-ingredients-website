import { company } from "@content/company";
import { homeContent } from "@content/pages/home";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { CertBadge } from "@/components/ui/cert-badge";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import { getCatalog, type Segment } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { cn } from "@/lib/utils";

const copy = homeContent.hero;

/**
 * The six places the hero tiles move through, clockwise (see `tile-step` in globals.css), and the
 * place each category's tile starts at, in catalogue order.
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
/** Seconds each tile spends on one place, including the move to the next. */
const STEP = 3.2;

export function HomeHero() {
  const segments = getCatalog().segments;
  const byId = new Map(segments.map((segment) => [segment.id, segment]));
  const shortcuts = copy.shortcuts.map((id) => {
    const segment = byId.get(id);
    if (!segment) throw new Error(`content/pages/home.ts hero.shortcuts: no category "${id}"`);
    return segment;
  });

  return (
    // From `lg` the hero fills the screen below the header: the text column (zoomed by --s to fit)
    // on the left and the navy tile panel (--panel wide, tiles zoomed by --t) on the right. Sizes
    // and variables: `hero-scale` in globals.css.
    <section className="relative flex min-h-[calc(100svh-61px)] flex-col hero-scale lg:h-(--hero-h) lg:min-h-0">
      <div className="group/tiles absolute inset-y-0 right-0 hidden w-(--panel) flex-col items-center justify-center overflow-hidden rounded-bl-[48px] bg-navy-panel-wide lg:flex">
        <Topo name="hero-panel" className="opacity-[0.12]" />
        <div
          aria-hidden="true"
          className="absolute -top-40 -right-30 size-[520px] rounded-full bg-cyan-glow"
        />
        <div className="relative h-[776px] w-[596px] shrink-0 [zoom:var(--t)]">
          {segments.map((segment, index) => (
            <HeroTile key={segment.id} segment={segment} place={START_PLACE[index] ?? index} />
          ))}
        </div>
      </div>

      <Container size="wide" className="relative lg:flex lg:min-h-0 lg:flex-1">
        {/*
         * From `lg` the column fills the hero's height and the width up to the panel (the reserve
         * after it keeps the panel and gap clear). The spacers hold the design's gaps and shrink
         * towards their minimum on shorter screens; the top and bottom ones also take any extra
         * height, so the content stays centred.
         */}
        <div className="pt-6 lg:flex lg:min-w-0 lg:flex-1 lg:[zoom:var(--s)] lg:flex-col lg:pt-0">
          <Spacer className="min-h-4 flex-[1_1_40px]" />
          <h1 className="border-l-2 border-accent pl-2.5 font-sans text-[13px] leading-[1.35] font-semibold text-teal-text lg:flex lg:items-center lg:gap-2.5 lg:border-0 lg:pl-0 lg:text-(length:--hero-eyebrow) lg:leading-[1.2] lg:tracking-[0.02em]">
            <span aria-hidden="true" className="hidden h-0.5 w-6 shrink-0 bg-accent lg:block" />
            {copy.eyebrow}
          </h1>
          <Spacer className="min-h-3.5 flex-[0_1_36px]" />
          <p className="mt-3 font-display text-[32px] leading-[1.1] font-bold tracking-[-0.02em] whitespace-nowrap text-primary lg:mt-0 lg:text-(length:--hero-headline) lg:leading-[1.05]">
            {copy.headline.map((line, index) => (
              <span key={line.accent}>
                {index > 0 && <br />}
                <span className="text-teal">{line.accent}</span> {line.rest}
              </span>
            ))}
          </p>

          <Spacer className="min-h-3.5 flex-[0_1_41px]" />
          <p className="mt-4 text-[15px] leading-normal text-ink-muted lg:mt-0 lg:max-w-(--hero-intro-width) lg:text-(length:--hero-intro) lg:leading-[1.55]">
            {copy.intro}
          </p>
          <p className="mt-3 inline-flex items-center gap-[7px] rounded-full bg-ice py-1.5 pr-3 pl-[9px] text-[12.5px] font-semibold text-teal-text lg:hidden">
            <Icon name="weight" strokeWidth={1.8} className="size-[15px] text-teal" />
            {copy.mobileVolume}
          </p>
          <Spacer className="min-h-5 flex-[0_1_59px]" />

          {/* Two search fields: the desktop one has a button and a longer placeholder. */}
          <Form
            action="/products"
            role="search"
            className="mt-[18px] flex h-[54px] items-center gap-2.5 rounded-[14px] border border-divider bg-canvas px-4 shadow-[0_18px_36px_-22px_rgb(12_30_60/0.45)] focus-within:border-accent lg:hidden"
          >
            <Icon name="search" strokeWidth={1.75} className="size-5 shrink-0 text-primary" />
            <input
              type="search"
              name="q"
              enterKeyHint="search"
              aria-label="Search ingredients by name or INCI name"
              placeholder={copy.mobileSearchPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle"
            />
          </Form>
          <Form
            action="/products"
            role="search"
            className="flex items-center gap-3 rounded-2xl bg-canvas py-2 pr-2 pl-[22px] shadow-float focus-within:ring-2 focus-within:ring-accent max-lg:hidden"
          >
            <Icon name="search" strokeWidth={1.75} className="size-[22px] shrink-0 text-primary" />
            <input
              type="search"
              name="q"
              enterKeyHint="search"
              aria-label="Search ingredients by name or INCI name"
              placeholder={copy.searchPlaceholder}
              className="h-(--hero-input-h) min-w-0 flex-1 bg-transparent text-(length:--hero-input) text-ink outline-none placeholder:text-ink-subtle"
            />
            <button
              type="submit"
              className="h-[52px] shrink-0 rounded-[10px] bg-primary px-8 text-[15px] font-bold text-white transition-colors hover:bg-primary-hover"
            >
              {copy.searchButton}
            </button>
          </Form>

          <Spacer className="min-h-3 flex-[0_1_18px]" />
          {/* The label and the chips wrap as one row, so narrower columns split them evenly. */}
          <div className="flex flex-wrap items-center gap-2 max-lg:hidden">
            <span className="mr-1.5 text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">
              {copy.browseLabel}
            </span>
            <ul role="list" className="contents">
              {shortcuts.map((segment) => (
                <li key={segment.id}>
                  <Link
                    href={segmentHref(segment)}
                    title={`View ${segment.shortLabel}`}
                    className="inline-flex items-center gap-[7px] rounded-full border border-divider bg-canvas py-(--hero-chip-y) pr-(--hero-chip-r) pl-(--hero-chip-l) text-(length:--hero-chip) font-semibold text-primary shadow-[0_1px_2px_rgb(32_75_138/0.06)] transition-[border-color,background-color,box-shadow,translate] duration-200 hover:-translate-y-px hover:border-accent hover:bg-accent-soft/50 hover:shadow-[0_6px_14px_-8px_rgb(33_168_193/0.55)]"
                  >
                    <Icon name={segment.icon} className="size-4 text-teal" />
                    {segment.shortLabel}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <Spacer className="min-h-5 flex-[0_1_44px]" />
          {/* Desktop: the volume note and the certifications share a row under a divider. */}
          <div className="lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-6 lg:border-t lg:border-line lg:pt-6">
            <p className="text-(length:--hero-volume) leading-[1.55] text-ink-subtle max-lg:hidden">
              {copy.volume.before} <b className="text-teal-text">{copy.volume.highlight}</b>{" "}
              {copy.volume.after}
            </p>
            <ul className="mt-[18px] flex items-center gap-2.5 lg:mt-0 lg:gap-7">
              {company.certifications.map((cert, index) => (
                <li
                  key={cert.name}
                  className="flex flex-1 items-center gap-2.5 lg:flex-none lg:gap-7"
                >
                  {index > 0 && (
                    <span aria-hidden="true" className="h-[30px] w-px bg-line lg:h-11" />
                  )}
                  <span className="flex items-center gap-[9px] lg:gap-3.5">
                    <CertBadge lines={cert.seal} className="size-10 lg:size-[60px]" />
                    <span className="flex flex-col lg:gap-0.5">
                      <span className="font-display text-[12.5px] leading-tight font-bold text-primary lg:text-[15px] lg:leading-[1.2]">
                        {cert.name}
                        <span className="max-lg:hidden"> {cert.status}</span>
                      </span>
                      <span className="text-[11.5px] leading-[1.3] font-medium text-ink-muted lg:text-[13px]">
                        <span className="lg:hidden">{cert.status}</span>
                        <span className="max-lg:hidden">{cert.description}</span>
                      </span>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <Spacer className="min-h-4 flex-[1_1_40px]" />
        </div>
        <div
          aria-hidden="true"
          className="hidden shrink-0 lg:block lg:w-[calc(var(--panel)+var(--hero-gap)-var(--pad))]"
        />
      </Container>

      {/* Phones and tablets: the categories follow the introduction on a navy panel. */}
      <section
        aria-labelledby="hero-categories"
        className="relative mt-6 flex-1 overflow-hidden rounded-t-[28px] bg-navy-panel px-5 pt-5 pb-7 sm:px-8 lg:hidden"
      >
        <Topo name="hero-panel-mobile" className="opacity-10" />
        <div
          aria-hidden="true"
          className="absolute -top-[140px] -right-[140px] size-[360px] rounded-full bg-cyan-glow opacity-90"
        />
        <div className="relative flex items-baseline justify-between">
          <h2 id="hero-categories" className="font-display text-[17px] font-bold text-white">
            {copy.categoriesTitle}
          </h2>
          <Link href="/products" className="text-[13px] font-semibold text-cyan-light">
            {copy.viewAll}
          </Link>
        </div>
        <ul className="relative mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {segments.map((segment) => (
            <li key={segment.id}>
              <Link
                href={segmentHref(segment)}
                className="flex min-h-16 items-center gap-2 rounded-[14px] border border-line bg-canvas py-2 pr-1.5 pl-2 shadow-[0_10px_22px_-18px_rgb(32_75_138/0.55)]"
              >
                <Image
                  src={segment.image}
                  alt=""
                  width={490}
                  height={224}
                  unoptimized
                  className="size-11 shrink-0 rounded-[10px] object-cover"
                />
                <span className="min-w-0 flex-1 font-display text-[13.5px] leading-[1.2] font-bold text-primary">
                  {segment.shortLabel}
                </span>
                <Icon
                  name="chevron-right"
                  strokeWidth={2}
                  className="size-3.5 shrink-0 text-teal"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}

/** A flexible vertical gap in the desktop text column (hidden on phones and tablets). */
function Spacer({ className }: { className: string }) {
  return <span aria-hidden="true" className={cn("hidden lg:block", className)} />;
}

function HeroTile({ segment, place }: { segment: Segment; place: number }) {
  const [x, y] = PLACES[place] ?? PLACES[0];
  return (
    <Link
      href={segmentHref(segment)}
      style={{
        transform: `translate(${x}px, ${y}px)`,
        animationDelay: `${(-STEP * place).toFixed(1)}s`,
      }}
      className="absolute top-0 left-0 flex h-[204px] w-[245px] animate-tile-step flex-col overflow-hidden rounded-[20px] border border-line bg-canvas shadow-tile will-change-transform group-focus-within/tiles:[animation-play-state:paused] group-hover/tiles:[animation-play-state:paused] hover:shadow-[0_26px_44px_-22px_rgb(32_75_138/0.6)]"
    >
      <Image
        src={segment.image}
        alt={segment.imageAlt}
        width={490}
        height={224}
        unoptimized
        loading="eager"
        className="h-28 w-full object-cover"
      />
      <span className="flex flex-col gap-1.5 px-[18px] py-3.5">
        <span className="font-display text-[17px] font-bold text-primary">
          {segment.shortLabel}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-teal-text">
          {copy.tileAction} <Icon name="arrow-right" strokeWidth={1.75} className="size-[13px]" />
        </span>
      </span>
    </Link>
  );
}
