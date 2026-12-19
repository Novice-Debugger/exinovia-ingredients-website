import { company } from "@content/company";
import { homeContent } from "@content/pages/home";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { CertBadge } from "@/components/ui/cert-badge";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { brandIconPaths } from "@/components/ui/brand-icons";
import { Topo } from "@/components/ui/topo";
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
      {/* Phones and tablets: contour lines behind the text, fading out towards the panel. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[430px] mask-[linear-gradient(#000_80%,transparent_96%)] lg:hidden"
      >
        <div className="absolute inset-0 bg-[url(/patterns/hero-mobile.svg)] bg-cover bg-top-right sm:bg-[url(/patterns/hero.svg)]" />
        <MobileMarker />
      </div>

      <Container size="wide" className="relative lg:flex lg:min-h-0 lg:flex-1">
        {/*
         * The column fills the hero's height and the width up to the panel (the reserve after it
         * keeps the panel and gap clear). The spacers hold the design's gaps and shrink towards
         * their minimum on shorter screens; the first and last also take any extra height.
         */}
        <div className="pt-6 lg:flex lg:min-w-0 lg:flex-1 lg:[zoom:var(--s)] lg:flex-col lg:pt-0">
          <Spacer className="min-h-7 flex-[1_1_38px]" />
          <h1 className="border-l-2 border-accent pl-2.5 font-sans text-[13px] leading-[1.35] font-semibold text-teal-text lg:flex lg:items-center lg:gap-2.5 lg:border-0 lg:pl-0 lg:text-sm lg:leading-[1.2] lg:tracking-[0.02em]">
            <span aria-hidden="true" className="hidden h-0.5 w-6 shrink-0 bg-accent lg:block" />
            {copy.eyebrow}
          </h1>
          <Spacer className="min-h-5 flex-[0_1_35px]" />
          <p className="mt-3 font-display text-[clamp(26px,8.2vw,32px)] leading-[1.1] font-bold tracking-[-0.02em] whitespace-nowrap text-primary lg:mt-0 lg:text-[64px] lg:leading-[1.05]">
            {copy.headline.map((line, index) => (
              <span key={line.accent}>
                {index > 0 && <br />}
                <span className="text-teal">{line.accent}</span> {line.rest}
              </span>
            ))}
          </p>
          <Spacer className="min-h-6 flex-[0_1_39px]" />
          <p className="mt-4 text-[15px] leading-normal text-ink-muted lg:mt-0 lg:max-w-[600px] lg:text-[17px] lg:leading-[1.55]">
            {copy.intro}
          </p>
          <Spacer className="min-h-7 flex-[0_1_58px]" />

          {/* Two search fields: the desktop one has a button and a longer placeholder. */}
          <Form
            action="/ingredients"
            role="search"
            className="mt-5 flex h-[54px] items-center gap-2.5 rounded-[14px] border border-divider bg-canvas px-4 shadow-[0_18px_36px_-22px_rgb(12_30_60/0.45)] focus-within:border-accent lg:hidden"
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
            action="/ingredients"
            role="search"
            className="flex items-center gap-3 rounded-2xl bg-canvas py-2 pr-2 pl-[22px] shadow-float focus-within:ring-2 focus-within:ring-accent max-lg:hidden lg:max-w-[600px]"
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
              className="h-[52px] shrink-0 rounded-[10px] bg-primary px-8 text-[15px] font-bold text-white transition-colors hover:bg-primary-hover"
            >
              {copy.searchButton}
            </button>
          </Form>
          <Spacer className="min-h-7 flex-[0_1_94px]" />

          <div className="mt-5 border-t border-line pt-3.5 lg:mt-0 lg:pt-[18px]">
            <p className="text-sm leading-[1.55] text-ink-subtle lg:text-[15px]">
              <span className="lg:hidden">{copy.mobileVolumeBefore}</span>
              <span className="max-lg:hidden">{copy.volume.before}</span>{" "}
              <b className="text-teal-text">{copy.volume.highlight}</b> {copy.volume.after}
            </p>
            <ul className="mt-3 flex items-center gap-2.5 lg:mt-6 lg:gap-7">
              {company.certifications.map((cert, index) => (
                <li
                  key={cert.name}
                  className="flex flex-1 items-center gap-2.5 sm:flex-none lg:gap-7"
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
          <Spacer className="min-h-6 flex-[1_1_46px]" />
        </div>
        <div
          aria-hidden="true"
          className="hidden shrink-0 lg:block lg:w-[calc(var(--panel)+var(--hero-gap)-var(--pad))]"
        />
      </Container>

      {/* Phones and tablets: the category cards in a still grid below the text. */}
      <section
        aria-labelledby="hero-categories"
        className="relative mt-6 overflow-hidden rounded-t-[28px] bg-navy-panel px-5 pt-6 pb-8 sm:px-8 lg:hidden"
      >
        <Topo name="hero-panel-mobile" className="opacity-10" />
        <div
          aria-hidden="true"
          className="absolute -top-[140px] -right-[140px] size-[360px] rounded-full bg-cyan-glow opacity-90"
        />
        <div className="relative flex items-center justify-between gap-4">
          <h2 id="hero-categories" className="font-display text-lg font-bold text-white">
            {copy.categoriesTitle}
          </h2>
          <Link
            href="/ingredients"
            className="-my-3 shrink-0 py-3 text-sm font-semibold text-cyan-light focus-visible:outline-white"
          >
            {copy.viewAll}
          </Link>
        </div>
        <ul role="list" className="relative mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {segments.map((segment) => (
            <li key={segment.id}>
              <Link
                href={segmentHref(segment)}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-canvas shadow-tile focus-visible:outline-white"
              >
                <Image
                  src={segment.image}
                  alt=""
                  width={490}
                  height={224}
                  unoptimized
                  className="aspect-[490/224] w-full object-cover"
                />
                <span className="flex flex-col gap-1 px-3.5 py-3">
                  <span className="font-display text-[15px] leading-[1.3] font-bold text-primary">
                    {segment.shortLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-teal-text">
                    {copy.tileAction}{" "}
                    <Icon name="arrow-right" strokeWidth={1.75} className="size-[13px]" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Desktop: the category cards. They pause while the panel is hovered or focused. */}
      <div className="group/tiles absolute inset-y-0 right-0 hidden w-(--panel) flex-col items-center justify-center overflow-hidden rounded-bl-[48px] bg-navy-panel-wide lg:flex">
        <Topo name="hero-panel" className="opacity-12" />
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
        {/* The card text stays readable when a short screen shrinks the cards. */}
        <span className="font-display text-[max(17px,13px/var(--t))] leading-[1.4] font-bold text-primary">
          {segment.shortLabel}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[max(13px,11px/var(--t))] leading-[1.4] font-semibold text-teal-text">
          {copy.tileAction} <Icon name="arrow-right" strokeWidth={1.75} className="size-[13px]" />
        </span>
      </span>
    </Link>
  );
}

/** Phones and tablets: a single marker beside the headline's last line. */
function MobileMarker() {
  return (
    <svg
      viewBox="330 60 60 160"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="absolute top-[60px] right-0 h-40 w-[60px]"
    >
      <path
        d="M354 118C354 90 374 80 394 70M354 162C354 190 378 196 394 204"
        stroke="#9fc3e2"
        strokeDasharray="3 5"
        strokeWidth="1.1"
      />
      <circle cx="354" cy="140" r="22" fill="#fff" fillOpacity=".9" stroke="#bfe3ec" />
      <circle cx="354" cy="140" r="16" className="fill-ice" />
      <path
        d={brandIconPaths["cosmetic-items"]}
        transform="translate(345.5 131.5) scale(.7083)"
        strokeWidth="2.03"
        className="stroke-teal"
      />
    </svg>
  );
}
