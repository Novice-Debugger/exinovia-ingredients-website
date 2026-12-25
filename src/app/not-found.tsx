import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { SiteChrome } from "@/components/layout/site-chrome";
import { CatalogueBand } from "@/components/catalog/catalogue-band";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { catalogueLink, enquiryLink } from "@/config/navigation";
import { getCatalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

const destinations = [
  {
    href: "/",
    icon: "globe",
    title: "Home",
    body: "Start again from the home page.",
  },
  {
    href: catalogueLink.href,
    icon: "search",
    title: catalogueLink.label,
    body: "Browse every ingredient by name, INCI name or CAS number.",
  },
  {
    href: enquiryLink.href,
    icon: "quotation",
    title: enquiryLink.label,
    body: "Tell us the ingredients, grades and quantities you need.",
  },
];

export default function NotFound() {
  const { segments } = getCatalog();
  return (
    <SiteChrome>
      <CatalogueBand
        labelledBy="not-found-title"
        gradient
        className="pt-8 pb-10 md:pt-10 md:pb-12 lg:pt-12 lg:pb-16"
      >
        <p className="flex items-center gap-2.5 text-xs font-bold tracking-[0.16em] text-cyan-light uppercase">
          <span aria-hidden="true" className="h-0.5 w-6 shrink-0 bg-cyan-light" />
          Error 404
        </p>
        <h1
          id="not-found-title"
          className="mt-3 font-display text-[2rem] leading-[1.12] font-bold tracking-[-0.02em] text-white md:text-[2.5rem] lg:text-[2.875rem] lg:leading-[1.08]"
        >
          This page could not be{" "}
          <span className="font-accent font-light text-cyan-light italic">found.</span>
        </h1>
        <p className="mt-3.5 max-w-[600px] text-[15px] leading-[1.6] text-white/85 lg:text-base">
          The page or ingredient may have moved, or the address may be mistyped. Search the
          catalogue, or use one of the links below.
        </p>
        <Form
          action={catalogueLink.href}
          role="search"
          className="on-white relative mt-6 max-w-[560px] lg:mt-7"
        >
          <Icon
            name="search"
            strokeWidth={2}
            className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-ink-subtle"
          />
          <input
            type="search"
            name="q"
            placeholder="Name, INCI or CAS"
            aria-label="Search ingredients"
            className="h-[52px] w-full rounded-[14px] border border-transparent bg-canvas pr-[104px] pl-11 text-[15px] text-ink placeholder:text-ink-subtle focus:ring-4 focus:ring-cyan-light/60 focus:outline-none"
          />
          <button
            type="submit"
            className="absolute top-1.5 right-1.5 h-10 rounded-[10px] bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Search
          </button>
        </Form>
      </CatalogueBand>

      <Container size="wide" className="mt-8 lg:mt-14">
        <h2 className="font-display text-[1.375rem] font-bold text-primary lg:text-[1.625rem]">
          Where would you like to go?
        </h2>
        <ul className="mt-4 grid gap-3 md:grid-cols-3 md:gap-5 lg:mt-5">
          {destinations.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group flex h-full items-start gap-4 rounded-[20px] border border-line bg-canvas p-5 shadow-[0_14px_30px_-28px_rgb(32_75_138/0.6)] transition-colors hover:border-cyan-edge lg:p-6"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ice text-teal">
                  <Icon name={item.icon} strokeWidth={1.75} className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-display text-[17px] font-bold text-primary group-hover:text-teal-text">
                    {item.title}
                    <Icon name="arrow-right" strokeWidth={2} className="size-3.5 shrink-0" />
                  </span>
                  <span className="mt-1 block text-[14.5px] leading-[1.5] text-ink-muted">
                    {item.body}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase lg:mt-12">
          Ingredient categories
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {segments.map((segment) => (
            <li key={segment.id}>
              <Link
                href={segmentHref(segment)}
                className="inline-flex h-10 items-center rounded-full border border-line bg-canvas px-4 text-sm font-semibold text-primary transition-colors hover:border-cyan-edge hover:text-teal-text"
              >
                {segment.label}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </SiteChrome>
  );
}
