import { brand } from "@content/brand";
import { homeContent } from "@content/pages/home";
import { ArrowRight, Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo-mark";
import { SegmentCard } from "@/components/catalog/segment-card";
import { CtaBand } from "@/components/layout/cta-band";
import { Lifecycle } from "@/components/sections/lifecycle";
import { ProcessSteps } from "@/components/sections/process-steps";
import { ThreeE } from "@/components/sections/three-e";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EyebrowHeading } from "@/components/ui/eyebrow-heading";
import { Icon } from "@/components/ui/icon";
import { getCatalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { fill } from "@/lib/content/tokens";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ description: brand.oneLiner, path: "/" });

export default function HomePage() {
  const catalog = getCatalog();
  const { hero } = homeContent;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-gradient">
        <div className="absolute inset-0 bg-molecule-pattern opacity-70" aria-hidden="true" />
        <LogoMark
          id="hero-watermark"
          tone="inverse"
          className="pointer-events-none absolute -top-16 -right-24 h-[34rem] w-auto opacity-[0.06]"
        />
        <Container className="relative grid items-center gap-12 pt-16 pb-28 sm:pt-20 lg:grid-cols-[1.2fr_0.8fr] lg:pb-32">
          <div>
            <p className="text-sm font-semibold tracking-wide text-accent uppercase">
              {hero.eyebrow}
            </p>
            {/* Signature pairing (WS06): Red Hat Display Bold with a Fraunces SemiBold Italic accent. */}
            <h1 className="mt-5 text-[2.5rem] leading-[1.05] font-bold text-white sm:text-[3.5rem] lg:text-[4rem]">
              {brand.tagline.text.split(" ").map((word, index, words) => (
                <span
                  key={word}
                  className={index === words.length - 1 ? "block font-accent text-accent" : "block"}
                >
                  {word}
                </span>
              ))}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">{hero.subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={hero.primaryCta.href} variant="inverse" size="lg">
                {hero.primaryCta.label} <ArrowRight className="size-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink
                href={hero.secondaryCta.href}
                size="lg"
                className="border border-white/40 bg-transparent text-white shadow-none hover:bg-white/10"
              >
                {hero.secondaryCta.label}
              </ButtonLink>
            </div>

            <Form action="/products" role="search" className="mt-10 max-w-xl">
              <label htmlFor="hero-search" className="sr-only">
                Search the ingredient portfolio
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-white/60"
                  aria-hidden="true"
                />
                <input
                  id="hero-search"
                  type="search"
                  name="q"
                  placeholder={hero.searchPlaceholder}
                  className="h-12 w-full rounded-control border border-white/25 bg-white/10 pr-4 pl-12 text-white placeholder:text-white/55 focus:border-accent focus:bg-white/15 focus:outline-none"
                />
              </div>
            </Form>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/60">
              <span>Explore:</span>
              {hero.exploreSuggestions.map((term) => (
                <Link
                  key={term}
                  href={`/products?q=${encodeURIComponent(term)}`}
                  className="text-white/85 underline-offset-4 hover:text-white hover:underline"
                >
                  {term}
                </Link>
              ))}
            </div>
          </div>

          {/* Illustrates the requirement-led enquiry (decorative). */}
          <div aria-hidden="true" className="mx-auto hidden w-full max-w-sm lg:block">
            <div className="rounded-card bg-white p-6 shadow-2xl">
              <p className="text-xs font-semibold tracking-wide text-ink-subtle uppercase">
                {hero.exampleRequirement.title}
              </p>
              <dl className="mt-3 divide-y divide-line">
                {hero.exampleRequirement.rows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between py-3 text-sm">
                    <dt className="text-ink-muted">{row.label}</dt>
                    <dd className="font-medium text-ink">{row.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex h-11 items-center justify-center gap-2 rounded-control bg-primary text-sm font-semibold text-white">
                {hero.exampleRequirement.action} <ArrowRight className="size-4" />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Highlights */}
      <Container className="relative -mt-14">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-[var(--color-line)] shadow-card lg:grid-cols-4">
          {homeContent.highlights.map((item) => (
            <div key={item.label} className="flex flex-col-reverse bg-canvas px-5 py-6 text-center">
              <dt className="mt-1 text-sm text-ink-muted">{item.label}</dt>
              <dd className="font-display text-xl font-bold text-primary sm:text-2xl">
                {fill(item.value)}
              </dd>
            </div>
          ))}
        </dl>
      </Container>

      {/* Portfolio */}
      <Container className="mt-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <EyebrowHeading
            {...homeContent.portfolio}
            subtitle={fill(homeContent.portfolio.subtitle)}
          />
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Explore all ingredients <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.segments.map((segment) => (
            <SegmentCard key={segment.id} segment={segment} href={segmentHref(segment)} />
          ))}
        </div>
      </Container>

      {/* Capabilities (service pillars CS01–CS06) */}
      <Container className="mt-24">
        <EyebrowHeading
          eyebrow={homeContent.capabilities.eyebrow}
          title={homeContent.capabilities.title}
          subtitle={homeContent.capabilities.subtitle}
          className="mb-10"
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {homeContent.capabilities.items.map((item, index, items) => (
            <div
              key={item.pillar}
              className={cn(
                "flex reveal flex-col rounded-card border border-line p-6",
                // With five cards, the first spans two columns so neither grid leaves a gap.
                index === 0 && items.length === 5 && "sm:col-span-2",
              )}
            >
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon name={item.icon} className="size-5" />
              </span>
              <p className="mt-5 text-xs font-semibold tracking-wide text-ink-subtle uppercase">
                {item.pillar}
              </p>
              <h3 className="mt-1.5 text-lg font-bold text-ink">{item.headline}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{item.body}</p>
              <Link
                href={item.link.href}
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                {item.link.label} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          ))}
        </div>
      </Container>

      {/* Lifecycle */}
      <section className="mt-24 bg-surface py-20">
        <Container className="reveal">
          <EyebrowHeading {...homeContent.lifecycle} className="mb-12" />
          <Lifecycle stages={brand.lifecycle.stages} />
        </Container>
      </section>

      {/* Approach */}
      <Container className="mt-24 reveal">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <EyebrowHeading
            eyebrow={homeContent.approach.eyebrow}
            title={homeContent.approach.title}
            subtitle={homeContent.approach.subtitle}
          />
          <Link
            href={homeContent.approach.link.href}
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            {homeContent.approach.link.label} <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <ProcessSteps steps={brand.approach.steps} />
      </Container>

      {/* Corporate confidence */}
      <section className="mt-24 bg-surface py-20">
        <Container className="grid reveal items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <p className="text-sm font-semibold tracking-wide text-accent-strong uppercase">
              {homeContent.corporate.eyebrow}
            </p>
            <h2 className="mt-2 text-[1.75rem] font-bold text-ink sm:text-4xl">
              {brand.story.headline}
            </h2>
            <p className="mt-4 leading-relaxed text-ink-muted">
              {brand.corporateDescription.paragraphs[0]}
            </p>
            <Link
              href={homeContent.corporate.link.href}
              className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              {homeContent.corporate.link.label}{" "}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <blockquote className="rounded-card border-l-4 border-primary bg-canvas p-8">
            <p className="font-accent text-2xl leading-snug text-primary">
              {brand.story.centralBelief}
            </p>
            <footer className="mt-4 text-sm text-ink-muted">{brand.essence.statement}</footer>
          </blockquote>
        </Container>
      </section>

      {/* Customers */}
      <Container className="mt-24">
        <EyebrowHeading {...homeContent.customers} className="mb-10" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {brand.customers.map((customer) => (
            <div key={customer.title} className="reveal rounded-card border border-line p-5">
              <Icon name={customer.icon} className="size-5 text-primary" />
              <h3 className="mt-4 font-semibold text-ink">{customer.title}</h3>
              <p className="mt-1 text-sm font-medium text-accent-strong">{customer.message}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{customer.body}</p>
            </div>
          ))}
        </div>
        <Link
          href="/industries"
          className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          Industries & customers <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Container>

      {/* Philosophy */}
      <div className="mt-24 reveal">
        <ThreeE
          eyebrow={homeContent.philosophy.eyebrow}
          subtitle={homeContent.philosophy.subtitle}
        />
      </div>

      {/* Custom sourcing */}
      <Container className="mt-20 reveal">
        <div className="flex flex-col items-start justify-between gap-6 rounded-card border border-line p-8 sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-ink">{homeContent.customSourcing.title}</h2>
            <p className="mt-2 leading-relaxed text-ink-muted">{homeContent.customSourcing.body}</p>
          </div>
          <ButtonLink href={homeContent.customSourcing.cta.href} variant="secondary" size="lg">
            {homeContent.customSourcing.cta.label}{" "}
            <ArrowRight className="size-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      </Container>

      <CtaBand {...homeContent.cta} />
    </>
  );
}
