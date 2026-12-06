import { homeContent } from "@content/pages/home";
import { ArrowRight, Check, ClipboardList, Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo-mark";
import { CategoryDirectory } from "@/components/catalog/category-directory";
import { CtaBand } from "@/components/layout/cta-band";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { SectionHeading } from "@/components/ui/section-heading";
import { getCatalog } from "@/lib/catalog";
import { interpolate } from "@/lib/content/interpolate";
import { getContentTokens } from "@/lib/content/tokens";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return pageMetadata({
    description: interpolate(homeContent.hero.subtitle, getContentTokens()),
    path: "/",
  });
}

export default function HomePage() {
  const catalog = getCatalog();
  const tokens = getContentTokens();
  const t = (template: string) => interpolate(template, tokens);
  const { hero, highlights, categoriesSection, steps, audiences, benefits, cta } = homeContent;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-gradient">
        <div className="absolute inset-0 bg-molecule-pattern" aria-hidden="true" />
        <LogoMark
          id="hero-watermark"
          tone="inverse"
          className="pointer-events-none absolute -top-16 -right-24 h-[34rem] w-auto opacity-[0.07]"
        />
        <Container className="relative grid items-center gap-12 pt-14 pb-28 sm:pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:pb-32">
          <div>
            <p className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/90 sm:text-sm">
              {hero.eyebrow}
            </p>
            <h1 className="mt-5 text-4xl leading-[1.08] font-bold text-white sm:text-5xl lg:text-[3.4rem]">
              {hero.title}
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/80">{t(hero.subtitle)}</p>

            <Form
              action="/products"
              role="search"
              className="mt-8 flex max-w-xl gap-2 rounded-full bg-white p-1.5 shadow-xl"
            >
              <label htmlFor="hero-search" className="sr-only">
                Search ingredients
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
                <input
                  id="hero-search"
                  type="search"
                  name="q"
                  placeholder={hero.searchPlaceholder}
                  className="h-12 w-full rounded-full bg-transparent pr-2 pl-12 text-base text-ink placeholder:text-ink-subtle focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-12 rounded-full bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                Search
              </button>
            </Form>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-white/70">
              <span>Popular:</span>
              {hero.popularSearches.map((term) => (
                <Link
                  key={term}
                  href={`/products?q=${encodeURIComponent(term)}`}
                  className="rounded-full border border-white/20 px-3 py-1 text-white/90 transition-colors hover:bg-white/10"
                >
                  {term}
                </Link>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold">
              <Link
                href={hero.primaryCta.href}
                className="inline-flex items-center gap-1.5 text-white hover:underline"
              >
                {hero.primaryCta.label} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href={hero.secondaryCta.href} className="text-white/75 hover:text-white">
                {hero.secondaryCta.label}
              </Link>
            </div>
          </div>

          {/* Decorative example of the quote-list flow */}
          <div aria-hidden="true" className="relative mx-auto hidden w-full max-w-sm lg:block">
            <div className="absolute -top-4 -left-6 z-10 rotate-[-6deg] rounded-xl bg-accent px-4 py-2 text-sm font-bold text-ink shadow-lg">
              From {tokens.minimumOrder}
            </div>
            <div className="rounded-3xl bg-white p-6 shadow-2xl">
              <div className="flex items-center gap-2">
                <ClipboardList className="size-5 text-primary" />
                <p className="font-semibold text-ink">{hero.exampleList.title}</p>
              </div>
              <ul className="mt-4 divide-y divide-line">
                {hero.exampleList.items.map((item) => (
                  <li key={item.name} className="flex items-center justify-between py-3">
                    <span className="text-sm font-medium text-ink">{item.name}</span>
                    <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-ink-muted">
                      {item.detail}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex h-11 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-white">
                Request quote <ArrowRight className="size-4" />
              </div>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-success">
                <Check className="size-3.5" /> Reply {tokens.responseTime}
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* Highlights */}
      <Container className="relative -mt-14">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-[var(--color-line)] shadow-card sm:grid-cols-4">
          {highlights.map((item) => (
            <div key={item.label} className="flex flex-col-reverse bg-canvas px-5 py-6 text-center">
              <dt className="text-sm text-ink-muted">{item.label}</dt>
              <dd className="font-display text-2xl font-bold text-primary sm:text-3xl">
                {t(item.value)}
              </dd>
            </div>
          ))}
        </dl>
      </Container>

      {/* Categories */}
      <Container className="mt-20 sm:mt-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            title={t(categoriesSection.title)}
            subtitle={t(categoriesSection.subtitle)}
          />
          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Search all products <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <CategoryDirectory catalog={catalog} headingLevel="h3" />
      </Container>

      {/* How it works */}
      <section id="how-it-works" className="mt-20 bg-surface py-20 sm:mt-24">
        <Container>
          <SectionHeading title={t(steps.title)} subtitle={t(steps.subtitle)} align="center" />
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.items.map((step, index) => (
              <li
                key={step.title}
                className="relative rounded-card border border-line bg-canvas p-6 shadow-sm"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-brand-gradient font-display text-lg font-bold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t(step.body)}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Audiences */}
      <Container className="mt-20 sm:mt-24">
        <SectionHeading title={t(audiences.title)} subtitle={t(audiences.subtitle)} />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {audiences.items.map((item) => (
            <div key={item.title} className="rounded-card border border-line p-6">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent-strong">
                <Icon name={item.icon} className="size-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t(item.body)}</p>
            </div>
          ))}
        </div>
      </Container>

      {/* Benefits */}
      <Container className="mt-20 sm:mt-24">
        <SectionHeading title={t(benefits.title)} align="center" />
        <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.items.map((item) => (
            <div key={item.title} className="text-center">
              <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Icon name={item.icon} className="size-5" />
              </span>
              <h3 className="mt-4 font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t(item.body)}</p>
            </div>
          ))}
        </div>
      </Container>

      <CtaBand
        title={t(cta.title)}
        body={t(cta.body)}
        primary={cta.primary}
        secondary={cta.secondary}
      />
    </>
  );
}
