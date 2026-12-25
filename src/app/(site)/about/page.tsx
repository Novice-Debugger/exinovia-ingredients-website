import { audiences } from "@content/audiences";
import { brand } from "@content/brand";
import { company } from "@content/company";
import { aboutContent as copy } from "@content/pages/about";
import { pageContent } from "@content/pages/pages";
import { Check, Compass, Eye, Target } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { SectionEyebrow, SectionTitle } from "@/components/ui/section-heading";
import { Topo } from "@/components/ui/topo";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  absoluteTitle: pageContent.about.seoTitle,
  description: pageContent.about.seoDescription,
  path: "/about",
});

const TITLE_SIZE = "text-[28px] leading-[1.15] md:text-[29px] lg:text-[36px]";
const card =
  "rounded-[22px] border border-line bg-canvas shadow-[0_22px_40px_-32px_rgb(32_75_138/0.5)]";

export default function AboutPage() {
  return (
    <>
      <Hero />
      <Container size="wide">
        <Intro />
        <StandFor />
        <Story />
      </Container>
      <Approach />
      <Container size="wide">
        <Quality />
        {copy.showFoundation && <Foundation />}
        <Audiences />
      </Container>
      <AboutCta />
    </>
  );
}

function Hero() {
  return (
    <section
      aria-labelledby="about-title"
      className="relative mx-4 h-[520px] overflow-hidden rounded-b-[22px] bg-[#eaf1f7] sm:mx-8 md:h-[421px] md:rounded-b-[28px]"
    >
      {/* Phones: a tall crop of the desktop photo (capsules and green clay) until EXN-ABOUT-01-M is supplied. */}
      <Image
        src={copy.hero.image}
        alt={copy.hero.imageAlt}
        fill
        preload
        sizes="100vw"
        className="object-cover object-[62%_100%] md:object-bottom"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(rgb(244_248_252/0.94)_0%,rgb(244_248_252/0.8)_30%,rgb(244_248_252/0)_52%)] md:bg-[linear-gradient(rgb(244_248_252/0.92)_0%,rgb(244_248_252/0.78)_24%,rgb(244_248_252/0)_44%)]"
      />
      <div className="relative px-[18px] pt-3.5 md:px-8 md:pt-[22px] lg:px-12">
        <Breadcrumbs items={[{ label: "About Us", href: "/about" }]} />
        {/* The design lets this heading wrap naturally rather than balancing its lines. */}
        <h1
          id="about-title"
          className="mx-auto mt-[22px] max-w-[820px] text-center font-display text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-wrap text-primary md:mt-[34px] md:text-[37px] md:leading-[1.12] lg:text-[46px]"
        >
          {copy.hero.title}{" "}
          <span className="font-accent font-light text-teal italic">{copy.hero.accent}</span>
        </h1>
      </div>
    </section>
  );
}

function Intro() {
  return (
    <section aria-label={copy.intro.eyebrow} className="motion-rise pt-9 md:pt-16">
      <SectionEyebrow>{copy.intro.eyebrow}</SectionEyebrow>
      <p className="mt-3.5 max-w-[980px] text-base leading-[1.65] text-ink-soft md:mt-4 md:text-[19px]">
        {copy.intro.body}
      </p>
    </section>
  );
}

function StandFor() {
  return (
    <section aria-labelledby="stand-for" className="motion-rise pt-11 md:pt-14 lg:pt-20">
      <SectionEyebrow>{copy.standFor.eyebrow}</SectionEyebrow>
      <SectionTitle
        id="stand-for"
        title={copy.standFor.title}
        accent={copy.standFor.accent}
        accentBreak="never"
        size={TITLE_SIZE}
        className="mt-4"
      />
      <p className="mt-3.5 max-w-[700px] text-[16.5px] leading-[1.6] text-ink-muted max-md:hidden">
        {copy.standFor.body}
      </p>
      <ul className="motion-stagger mt-5 grid gap-3 md:mt-8 md:grid-cols-3 md:gap-4">
        {copy.standFor.cards.map((item) => (
          <li
            key={item.title}
            className={cn(card, "overflow-hidden transition-colors hover:border-[#bfe3ec]")}
          >
            <Image
              src={item.image}
              alt=""
              width={1960}
              height={802}
              sizes="(min-width: 48rem) 33vw, 100vw"
              className={cn("h-[150px] w-full object-cover md:h-[195px]", item.imagePosition)}
            />
            <div className="p-[22px] pt-[18px] md:p-[30px] md:pt-[18px]">
              <p
                aria-hidden="true"
                className="font-accent text-[34px] leading-none font-light text-teal italic md:text-[35px] lg:text-[44px]"
              >
                {item.word}
              </p>
              <h3 className="mt-3.5 mb-1.5 font-display text-[17px] font-bold text-primary md:text-[19px]">
                {item.title}
              </h3>
              <p className="text-sm leading-[1.6] text-ink-muted md:text-[15px]">{item.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Story() {
  const { founder } = copy.story;
  return (
    <section
      aria-labelledby="who-we-are"
      className="motion-rise pt-12 md:pt-[67px] lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-12 lg:pt-24 xl:gap-[72px]"
    >
      <div>
        <SectionEyebrow>{copy.story.eyebrow}</SectionEyebrow>
        <SectionTitle
          id="who-we-are"
          title={copy.story.title}
          accent={copy.story.accent}
          accentBreak="never"
          size={TITLE_SIZE}
          className="mt-4"
        />
        {copy.story.paragraphs.map((paragraph) => (
          <p
            key={paragraph}
            className="mt-3.5 text-[15.5px] leading-[1.7] text-ink-soft md:mt-[18px] md:text-[17px] md:leading-[1.75]"
          >
            {paragraph}
          </p>
        ))}
        <Image
          src={copy.story.image}
          alt={copy.story.imageAlt}
          width={2048}
          height={768}
          sizes="(min-width: 64rem) 50vw, 100vw"
          className="mt-6 h-[240px] w-full rounded-[22px] object-cover max-md:hidden"
        />
      </div>
      <figure className="relative mt-6 overflow-hidden rounded-[24px] bg-surface p-5 md:mt-7 md:rounded-[32px] md:p-7 lg:mt-0">
        <Topo
          name="about-founder"
          mobile="about-founder-mobile"
          className="opacity-70 md:bg-(image:--topo)"
        />
        <div className="relative">
          <Image
            src={founder.image}
            alt={founder.imageAlt}
            width={1619}
            height={971}
            sizes="(min-width: 64rem) 45vw, 100vw"
            className="h-[240px] w-full rounded-[24px] object-cover object-[50%_25%] md:h-[320px]"
          />
          <blockquote className="mt-[18px] font-accent text-lg leading-[1.5] font-light text-primary italic md:mt-[22px] md:text-[21px]">
            <p>“{founder.quote}”</p>
          </blockquote>
          <figcaption className="mt-3 font-display text-[14.5px] font-bold text-primary md:mt-3.5 md:text-[15px]">
            {founder.name}
            <span className="font-sans text-[13px] font-medium text-ink-subtle max-md:block md:text-sm md:before:content-['_·_']">
              {founder.role}
            </span>
          </figcaption>
        </div>
      </figure>
    </section>
  );
}

function Approach() {
  return (
    <section
      aria-labelledby="approach"
      className="motion-rise relative mt-12 overflow-hidden rounded-[28px] bg-surface px-5 py-10 md:mx-8 md:mt-[67px] md:rounded-[40px] md:px-10 md:py-16 lg:mt-24"
    >
      <Topo
        name="about-approach"
        mobile="about-approach-mobile"
        className="opacity-70 md:bg-(image:--topo)"
      />
      <div className="relative">
        <div className="md:text-center">
          <SectionEyebrow className="md:justify-center">{copy.approach.eyebrow}</SectionEyebrow>
          <SectionTitle
            id="approach"
            title={copy.approach.title}
            accent={copy.approach.accent}
            accentBreak="never"
            size={TITLE_SIZE}
            className="mt-4"
          />
          <p className="mx-auto mt-3.5 max-w-[680px] text-[16.5px] leading-[1.6] text-ink-muted max-md:hidden">
            {copy.approach.body}
          </p>
        </div>
        <ol className="motion-stagger mt-5 grid gap-2.5 md:mt-10 md:grid-cols-2 md:gap-4 lg:grid-cols-4">
          {copy.approach.items.map((item, index) => (
            <li key={item.title} className={cn(card, "p-5 md:p-[26px]")}>
              <span className="flex size-12 items-center justify-center rounded-[14px] bg-ice">
                <Icon name={item.icon} size={24} className="text-primary" />
              </span>
              <p
                aria-hidden="true"
                className="mt-4 text-xs font-bold tracking-[0.1em] text-teal-text"
              >
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-1 mb-1.5 font-display text-lg font-bold text-primary">
                {item.title}
              </h3>
              <p className="text-[14.5px] leading-[1.6] text-ink-muted">{item.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Quality() {
  return (
    <section aria-labelledby="quality" className="motion-rise pt-11 md:pt-[67px] lg:pt-24">
      <div className="md:grid md:grid-cols-2 md:items-end md:gap-7 lg:gap-[72px]">
        <div>
          <SectionEyebrow>{copy.quality.eyebrow}</SectionEyebrow>
          <SectionTitle
            id="quality"
            title={copy.quality.title}
            accent={copy.quality.accent}
            accentBreak="never"
            size={TITLE_SIZE}
            className="mt-4"
          />
        </div>
        <p className="mt-3 text-[15px] leading-[1.6] text-ink-muted md:mt-0 md:text-[16.5px] md:leading-[1.65]">
          <span className="md:hidden">{copy.quality.shortBody}</span>
          <span className="max-md:hidden">{copy.quality.body}</span>
        </p>
      </div>
      <ul className="motion-stagger mt-[18px] grid gap-3 md:mt-8 md:grid-cols-3 md:gap-5">
        {copy.quality.certificates.map((certificate) => (
          <li key={certificate.title} className={cn(card, "p-3.5 md:p-[18px]")}>
            <Image
              src={certificate.image}
              alt={certificate.imageAlt}
              width={1920}
              height={2560}
              sizes="(min-width: 48rem) 30vw, 100vw"
              className="aspect-[210/297] w-full rounded-[14px] border border-hairline object-cover"
            />
            <div className="flex items-start justify-between gap-2.5 px-1 pt-4 pb-1">
              <div>
                <h3 className="font-display text-lg font-bold text-primary">{certificate.title}</h3>
                <p className="text-sm text-ink-muted">
                  {certificate.body}
                  {certificate.body === "GSTIN" && company.gstin && ` ${company.gstin}`}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-white"
              >
                <Check className="size-4" strokeWidth={2.6} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Purpose, vision and mission: kept for later; hidden while `showFoundation` is false. */
function Foundation() {
  const items = [
    { icon: Compass, label: "Purpose", text: brand.purpose.statement },
    { icon: Eye, label: "Vision", text: brand.vision.statement },
    { icon: Target, label: "Mission", text: brand.mission.statement },
  ];
  return (
    <section aria-labelledby="foundation" className="motion-rise pt-14 lg:pt-24">
      <SectionEyebrow>{pageContent.about.foundationEyebrow}</SectionEyebrow>
      <h2 id="foundation" className="sr-only">
        {pageContent.about.foundationEyebrow}
      </h2>
      <ul className="motion-stagger mt-6 grid gap-4 md:grid-cols-3">
        {items.map(({ icon: ItemIcon, label, text }) => (
          <li key={label} className={cn(card, "p-6")}>
            <ItemIcon aria-hidden="true" className="size-6 text-teal" />
            <h3 className="mt-3 font-display text-lg font-bold text-primary">{label}</h3>
            <p className="mt-1.5 text-[15px] leading-[1.6] text-ink-muted">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Audiences() {
  return (
    <section aria-labelledby="audiences" className="motion-rise pt-11 md:pt-[67px] lg:pt-24">
      <SectionEyebrow>{copy.audiences.eyebrow}</SectionEyebrow>
      <SectionTitle
        id="audiences"
        title={copy.audiences.title}
        accent={copy.audiences.accent}
        accentBreak="never"
        size={TITLE_SIZE}
        className="mt-4"
      />
      <ul className="motion-stagger mt-5 grid gap-3 md:mt-8 md:grid-cols-2 md:gap-4">
        {audiences.map((audience) => (
          <li key={audience.id} className={cn(card, "flex flex-col rounded-[24px] p-5 md:p-7")}>
            {/* Phones get a taller crop of the same photo. */}
            <Image
              src={audience.mobileImage}
              alt={audience.imageAlt}
              width={1860}
              height={846}
              sizes="(min-width: 48rem) 1px, 100vw"
              className="mb-4 h-[140px] w-full rounded-[14px] object-cover md:hidden"
            />
            <Image
              src={audience.image}
              alt={audience.imageAlt}
              width={2172}
              height={724}
              sizes="(min-width: 48rem) 45vw, 1px"
              className="mb-4 h-[170px] w-full rounded-[14px] object-cover max-md:hidden"
            />
            <div className="flex items-center gap-3.5">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white md:size-14">
                <Icon name={audience.icon} className="size-6" />
              </span>
              <h3 className="font-display text-lg leading-[1.25] font-bold text-primary md:text-[21px]">
                {audience.name}
              </h3>
            </div>
            <dl className="mt-[18px] grid gap-3 lg:grid-cols-[1fr_1.3fr]">
              <div className="rounded-[14px] bg-surface px-4 py-3.5">
                <dt className="text-[11px] font-bold tracking-[0.12em] text-ink-subtle uppercase">
                  Your focus
                </dt>
                <dd className="mt-1 text-[15px] leading-[1.45] font-semibold text-ink-soft">
                  {audience.focus}
                </dd>
              </div>
              <div className="rounded-[14px] border border-[#cfeaf1] bg-[#f2fafc] px-4 py-3.5">
                <dt className="text-[11px] font-bold tracking-[0.12em] text-teal-text uppercase">
                  How we help
                </dt>
                <dd className="mt-1 text-[15px] leading-[1.45] font-medium text-ink-soft">
                  {audience.help}
                </dd>
              </div>
            </dl>
            <Link
              href={audience.link.href}
              className="mt-4 inline-flex items-center gap-2 self-start text-[14.5px] font-semibold text-teal-text hover:text-primary hover:underline"
            >
              {audience.link.label}
              <Icon name="arrow-right" strokeWidth={2} className="size-3.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Closing band. It sets its own space above the footer (`data-footer-flush`): 72 px from `md`; on
 * phones the footer's rounded top overlaps the band's last 28 px.
 */
function AboutCta() {
  return (
    <div data-footer-flush className="mt-9 max-md:-mb-7 md:mt-[72px] md:mb-[72px] md:px-8">
      <section
        aria-labelledby="about-cta"
        className="motion-rise relative overflow-hidden rounded-t-[28px] bg-[linear-gradient(120deg,#204b8a,#17406f)] px-5 pt-8 pb-16 md:rounded-[40px] md:px-8 md:py-[52px] lg:px-[72px]"
      >
        {/* Navy gradient and line pattern. EXN-ABOUT-14 (a photo under 80% navy) has not been supplied; the hero
            photo looked washed out under the navy with the pattern, so the band stays photo-free for now. */}
        <Topo name="about-cta" className="opacity-12" />
        <div className="relative flex flex-col gap-5 md:gap-[22px] lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <div>
            <SectionTitle
              id="about-cta"
              tone="dark"
              title={copy.cta.title}
              accent={copy.cta.accent}
              accentBreak="never"
              size="text-[26px] leading-[1.2] md:text-[29px] lg:text-[36px]"
            />
            <p className="mt-2.5 text-base text-white/85">{copy.cta.body}</p>
          </div>
          <div className="flex flex-col gap-2.5 md:flex-row lg:shrink-0">
            <Link
              href={copy.cta.primary.href}
              className="inline-flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-white px-[26px] text-[15px] font-bold text-primary transition-colors hover:bg-ice md:rounded-full"
            >
              {copy.cta.primary.label}
              <Icon name="arrow-right" strokeWidth={2} className="size-4" />
            </Link>
            <Link
              href={copy.cta.secondary.href}
              className="inline-flex h-[52px] items-center justify-center rounded-[14px] border-[1.5px] border-white/45 px-[26px] text-[15px] font-semibold text-white transition-colors hover:border-white md:rounded-full"
            >
              {copy.cta.secondary.label}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
