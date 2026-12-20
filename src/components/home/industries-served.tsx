import { homeContent } from "@content/pages/home";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { SectionEyebrow, SectionTitle } from "@/components/ui/section-heading";
import { Topo } from "@/components/ui/topo";

const copy = homeContent.industries;

/**
 * "Industries we serve": a statement of the industries supplied. Display only: industries have no
 * pages, so the cards are not links (only the phones' "not listed" tile links to the enquiry).
 */
export function IndustriesServed() {
  return (
    <section aria-labelledby="industries-title" className="pt-12 lg:pt-24 lg:pb-14">
      <Container size="wide">
        <div className="lg:grid lg:grid-cols-[1fr_470px] lg:items-end lg:gap-[72px]">
          <div>
            <SectionEyebrow>{copy.eyebrow}</SectionEyebrow>
            <SectionTitle
              id="industries-title"
              title={copy.title}
              accent={copy.accent}
              accentBreak="never"
              className="mt-4 lg:mt-5"
            />
          </div>
          <p className="mt-3.5 text-[15px] leading-[1.55] text-ink-muted lg:mt-0 lg:mb-2 lg:text-[16.5px] lg:leading-[1.6]">
            {copy.body}
          </p>
        </div>

        <div className="relative mt-6 overflow-hidden rounded-t-[28px] bg-surface px-5 pt-[22px] pb-8 max-md:-mx-5 sm:max-md:-mx-8 sm:max-md:px-8 md:rounded-[32px] md:p-6 lg:mt-11 xl:-mx-10 xl:rounded-[48px] xl:px-10 xl:pt-10 xl:pb-9">
          <Topo name="industries" mobile="industries-mobile" className="opacity-75" />
          <ul className="relative grid grid-cols-3 gap-2 md:grid-cols-2 md:gap-3.5 xl:grid-cols-4">
            {copy.items.map((item) => (
              <li
                key={item.title}
                className="flex min-h-[104px] flex-col gap-2.5 rounded-[14px] border border-line bg-canvas px-2 py-3 shadow-[0_12px_24px_-22px_rgb(32_75_138/0.55)] md:min-h-[262px] md:gap-0 md:overflow-hidden md:rounded-[20px] md:px-[22px] md:pt-[22px] md:pb-5 md:shadow-[0_22px_40px_-32px_rgb(32_75_138/0.5)]"
              >
                {item.image && (
                  <Image
                    src={item.image}
                    alt=""
                    width={1824}
                    height={862}
                    sizes="(min-width: 80rem) 25vw, (min-width: 48rem) 50vw, 33vw"
                    className="h-[58px] w-full rounded-[9px] object-cover md:-mx-[22px] md:-mt-[22px] md:mb-4 md:h-[150px] md:w-[calc(100%+44px)] md:max-w-none md:rounded-none"
                  />
                )}
                <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-ice max-md:hidden">
                  <Icon name={item.icon} className="size-6 text-primary" />
                </span>
                <h3 className="font-display text-xs leading-[1.3] font-bold text-wrap text-primary md:mt-4 md:mb-2 md:text-lg md:leading-tight">
                  {item.title}
                </h3>
                <p className="text-sm leading-[1.55] text-ink-muted max-md:hidden">{item.body}</p>
                <ul className="mt-auto flex flex-wrap gap-1.5 pt-[18px] max-md:hidden">
                  {item.tags.map((tag) => (
                    <li
                      key={tag}
                      className="rounded-full bg-frost px-2.5 py-1 text-xs font-semibold text-chip-ink"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
            {/* Phones: a ninth tile for industries not in the list. */}
            <li className="md:hidden">
              <Link
                href={copy.notListed.link.href}
                className="flex h-full min-h-[104px] flex-col justify-between gap-2.5 rounded-[14px] border-[1.5px] border-dashed border-[#9fd6e2] bg-canvas/60 px-2.5 py-3"
              >
                <span className="font-display text-xs leading-[1.3] font-bold text-primary">
                  {copy.notListed.title}
                </span>
                <span className="text-xs font-bold text-teal-text">
                  {copy.notListed.link.label} →
                </span>
              </Link>
            </li>
          </ul>

          <div className="relative mt-[18px] rounded-2xl border border-line bg-canvas/85 p-4 md:mt-7 md:flex md:items-center md:gap-7 md:rounded-[18px] md:px-[26px] md:py-[18px]">
            <p className="text-xs font-bold tracking-[0.14em] whitespace-nowrap text-ink-subtle uppercase">
              {copy.audienceLabel}
            </p>
            <span aria-hidden="true" className="h-[22px] w-px bg-divider max-md:hidden" />
            <p className="mt-1.5 text-sm leading-[1.55] font-semibold text-primary md:hidden">
              {copy.mobileAudiences}
            </p>
            <ul className="flex flex-wrap gap-x-[26px] gap-y-2 max-md:hidden">
              {copy.audiences.map((audience) => (
                <li
                  key={audience}
                  className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-primary"
                >
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                  {audience}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
