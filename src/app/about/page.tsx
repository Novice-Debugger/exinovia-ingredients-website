import { audiences } from "@content/audiences";
import { brand } from "@content/brand";
import { company } from "@content/company";
import { aboutContent as copy } from "@content/pages/about";
import { pageContent } from "@content/pages/pages";
import {
  Check,
  Compass,
  Eye,
  Fuel,
  type LucideIcon,
  MessageSquareText,
  Target,
  Users,
  ZoomIn,
} from "lucide-react";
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

const TITLE_SIZE = "text-[28px] leading-[1.15] md:text-[30px] lg:text-[36px]";
const card =
  "rounded-[22px] border border-line bg-canvas shadow-[0_22px_40px_-32px_rgb(32_75_138/0.5)]";

const approachIcons: Record<string, LucideIcon> = {
  quality: ZoomIn,
  volumes: Fuel,
  communication: MessageSquareText,
  partnership: Users,
};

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
      className="relative mx-4 h-[440px] overflow-hidden rounded-b-[22px] bg-[#eaf1f7] sm:mx-8 md:h-[420px] lg:h-[421px] lg:rounded-b-[28px]"
    >
      <Image
        src={copy.hero.image}
        alt={copy.hero.imageAlt}
        fill
        preload
        sizes="100vw"
        className="object-cover object-[60%_100%] md:object-bottom"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(rgb(244_248_252/0.95)_0%,rgb(244_248_252/0.82)_26%,rgb(244_248_252/0)_48%)] md:bg-[linear-gradient(rgb(244_248_252/0.92)_0%,rgb(244_248_252/0.78)_24%,rgb(244_248_252/0)_44%)]"
      />
      <div className="relative px-4 pt-3.5 sm:px-6 lg:px-12 lg:pt-[22px]">
        <Breadcrumbs items={[{ label: "About Us", href: "/about" }]} />
        <h1
          id="about-title"
          className="mx-auto mt-5 max-w-[820px] text-center font-display text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-primary md:mt-7 md:text-[40px] lg:mt-[34px] lg:max-w-[900px] lg:text-[46px] lg:leading-[1.12]"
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
    <section aria-label={copy.intro.eyebrow} className="pt-10 md:pt-14 lg:pt-16">
      <SectionEyebrow>{copy.intro.eyebrow}</SectionEyebrow>
      <p className="mt-4 max-w-[980px] text-[16.5px] leading-[1.65] text-ink-soft md:text-lg lg:text-[19px]">
        {copy.intro.body}
      </p>
    </section>
  );
}

function StandFor() {
  return (
    <section aria-labelledby="stand-for" className="pt-14 lg:pt-20">
      <SectionEyebrow>{copy.standFor.eyebrow}</SectionEyebrow>
      <SectionTitle
        id="stand-for"
        title={copy.standFor.title}
        accent={copy.standFor.accent}
        accentBreak="never"
        size={TITLE_SIZE}
        className="mt-4"
      />
      <p className="mt-3.5 max-w-[700px] text-[15px] leading-[1.6] text-ink-muted max-md:hidden lg:text-[16.5px]">
        {copy.standFor.body}
      </p>
      <ul className="mt-6 grid gap-4 md:mt-8 md:grid-cols-3 md:gap-4">
        {copy.standFor.cards.map((item) => (
          <li key={item.title} className={cn(card, "overflow-hidden")}>
            <Image
              src={item.image}
              alt=""
              width={1960}
              height={802}
              sizes="(min-width: 48rem) 33vw, 100vw"
              className={cn(
                "h-[150px] w-full object-cover md:h-[155px] lg:h-[195px]",
                item.imagePosition,
              )}
            />
            <div className="p-5 md:p-6 lg:p-[30px] lg:pt-[18px]">
              <p
                aria-hidden="true"
                className="font-accent text-[38px] leading-none font-light text-teal italic lg:text-[44px]"
              >
                {item.word}
              </p>
              <h3 className="mt-3.5 mb-1.5 font-display text-lg font-bold text-primary lg:text-[19px]">
                {item.title}
              </h3>
              <p className="text-[14.5px] leading-[1.6] text-ink-muted lg:text-[15px]">
                {item.body}
              </p>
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
      className="pt-14 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-12 lg:pt-24 xl:gap-[72px]"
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
            className="mt-4 text-base leading-[1.7] text-ink-soft lg:mt-[18px] lg:text-[17px] lg:leading-[1.75]"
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
          className="mt-6 h-[200px] w-full rounded-[22px] object-cover max-md:hidden md:h-[240px]"
        />
      </div>
      <figure className="relative mt-8 overflow-hidden rounded-[28px] bg-surface p-5 md:p-6 lg:mt-0 lg:rounded-[32px] lg:p-7">
        <Topo name="faq-card" className="opacity-70" />
        <div className="relative">
          <Image
            src={founder.image}
            alt={founder.imageAlt}
            width={1619}
            height={971}
            sizes="(min-width: 64rem) 45vw, 100vw"
            className="h-[240px] w-full rounded-[20px] object-cover object-[50%_25%] md:h-[320px] lg:rounded-[24px]"
          />
          <blockquote className="mt-5 font-accent text-lg leading-[1.5] font-light text-primary italic lg:mt-[22px] lg:text-[21px]">
            <p>“{founder.quote}”</p>
          </blockquote>
          <figcaption className="mt-3.5 font-display text-[15px] font-bold text-primary">
            {founder.name}
            <span className="font-sans text-sm font-medium text-ink-subtle max-md:block md:before:content-['_·_']">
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
      className="relative mt-14 overflow-hidden bg-surface px-5 py-12 sm:px-8 md:mx-8 md:rounded-[32px] md:py-14 lg:mt-24 lg:rounded-[40px] lg:px-10 lg:py-16"
    >
      <Topo name="why" mobile="why-mobile" className="opacity-70" />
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
          <p className="mx-auto mt-3.5 max-w-[680px] text-[15px] leading-[1.6] text-ink-muted max-md:hidden lg:text-[16.5px]">
            {copy.approach.body}
          </p>
        </div>
        <ol className="mt-6 grid gap-3 md:mt-10 md:grid-cols-2 md:gap-4 lg:grid-cols-4">
          {copy.approach.items.map((item, index) => {
            const ItemIcon = approachIcons[item.icon] ?? ZoomIn;
            return (
              <li key={item.title} className={cn(card, "p-[22px] lg:p-[26px]")}>
                <span className="flex size-12 items-center justify-center rounded-[14px] bg-ice">
                  <ItemIcon aria-hidden="true" className="size-5 text-primary" strokeWidth={1.8} />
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
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function Quality() {
  return (
    <section aria-labelledby="quality" className="pt-14 lg:pt-24">
      <div className="md:grid md:grid-cols-2 md:items-end md:gap-8 lg:gap-[72px]">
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
        <p className="mt-3.5 text-[15px] leading-[1.65] text-ink-muted md:mt-0 lg:text-[16.5px]">
          <span className="md:hidden">{copy.quality.shortBody}</span>
          <span className="max-md:hidden">{copy.quality.body}</span>
        </p>
      </div>
      <ul className="mt-6 grid gap-4 md:mt-8 md:grid-cols-3 lg:gap-5">
        {copy.quality.certificates.map((certificate) => (
          <li key={certificate.title} className={cn(card, "p-3.5 md:p-3 lg:p-[18px]")}>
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
    <section aria-labelledby="foundation" className="pt-14 lg:pt-24">
      <SectionEyebrow>{pageContent.about.foundationEyebrow}</SectionEyebrow>
      <h2 id="foundation" className="sr-only">
        {pageContent.about.foundationEyebrow}
      </h2>
      <ul className="mt-6 grid gap-4 md:grid-cols-3">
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
    <section aria-labelledby="audiences" className="pt-14 lg:pt-24">
      <SectionEyebrow>{copy.audiences.eyebrow}</SectionEyebrow>
      <SectionTitle
        id="audiences"
        title={copy.audiences.title}
        accent={copy.audiences.accent}
        accentBreak="never"
        size={TITLE_SIZE}
        className="mt-4"
      />
      <ul className="mt-6 grid gap-4 md:mt-8 md:grid-cols-2">
        {audiences.map((audience) => (
          <li
            key={audience.id}
            className={cn(card, "flex flex-col rounded-[24px] p-5 md:p-[22px] lg:p-7")}
          >
            {/* Phones get a taller crop of the same photo. */}
            <Image
              src={audience.mobileImage}
              alt={audience.imageAlt}
              width={1860}
              height={846}
              sizes="(min-width: 48rem) 1px, 100vw"
              className="mb-4 h-[150px] w-full rounded-[14px] object-cover md:hidden"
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
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white lg:size-14">
                <Icon name={audience.icon} className="size-6" />
              </span>
              <h3 className="font-display text-lg leading-[1.25] font-bold text-primary lg:text-[21px]">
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

function AboutCta() {
  return (
    <div className="mt-14 max-md:-mb-16 md:mt-[72px] md:px-8">
      <section
        aria-labelledby="about-cta"
        className="relative overflow-hidden rounded-t-[28px] bg-primary px-5 pt-9 pb-12 sm:px-8 md:rounded-[32px] md:px-7 md:py-10 lg:rounded-[40px] lg:px-[72px] lg:py-[52px]"
      >
        {/* No photo was supplied for this band yet: the hero photo under 80% navy stands in. */}
        <Image src={copy.hero.image} alt="" fill sizes="100vw" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-[rgb(32_75_138/0.8)]" />
        <div className="relative lg:flex lg:items-center lg:justify-between lg:gap-10">
          <div>
            <SectionTitle
              id="about-cta"
              tone="dark"
              title={copy.cta.title}
              accent={copy.cta.accent}
              accentBreak="never"
              size="text-[26px] leading-[1.2] md:text-[30px] lg:text-[36px]"
            />
            <p className="mt-2.5 text-[15px] text-white/85 lg:text-base">{copy.cta.body}</p>
          </div>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row lg:mt-0 lg:shrink-0">
            <Link
              href={copy.cta.primary.href}
              className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-white px-[26px] text-[15px] font-bold text-primary transition-colors hover:bg-ice"
            >
              {copy.cta.primary.label}
              <Icon name="arrow-right" strokeWidth={2} className="size-4" />
            </Link>
            <Link
              href={copy.cta.secondary.href}
              className="inline-flex h-[52px] items-center justify-center rounded-full border-[1.5px] border-white/45 px-[26px] text-[15px] font-semibold text-white transition-colors hover:border-white"
            >
              {copy.cta.secondary.label}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
