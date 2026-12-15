import { homeContent } from "@content/pages/home";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { SectionEyebrow, SectionTitle } from "@/components/ui/section-heading";
import { Topo } from "@/components/ui/topo";

const copy = homeContent.industries;

/**
 * "Industries we serve": a statement of the industries supplied. Display only: industries have no
 * pages, so the cards are not links.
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
          <ul className="relative grid gap-2.5 md:grid-cols-2 md:gap-3.5 xl:grid-cols-4">
            {copy.items.map((item) => (
              <li
                key={item.title}
                className="flex items-center gap-3.5 rounded-2xl border border-line bg-canvas py-3.5 pr-3.5 pl-3 shadow-[0_12px_24px_-22px_rgb(32_75_138/0.55)] md:min-h-[262px] md:flex-col md:items-stretch md:gap-0 md:rounded-[20px] md:px-[22px] md:pt-[22px] md:pb-5 md:shadow-[0_22px_40px_-32px_rgb(32_75_138/0.5)]"
              >
                <span className="flex size-[42px] shrink-0 items-center justify-center rounded-xl bg-ice md:size-12 md:rounded-[14px]">
                  <Icon name={item.icon} className="size-[21px] text-primary md:size-6" />
                </span>
                <div className="min-w-0 md:contents">
                  <h3 className="font-display text-base leading-[1.3] font-bold text-wrap text-primary md:mt-4 md:mb-2 md:text-lg md:leading-tight">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-[1.55] text-ink-muted max-md:hidden">{item.body}</p>
                  {/* Phones list the tags as a line; larger screens show them as chips. */}
                  <p className="mt-0.5 text-[13px] text-ink-subtle md:hidden">
                    {item.tags.join(" · ")}
                  </p>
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
                </div>
              </li>
            ))}
          </ul>

          <div className="relative mt-3.5 rounded-2xl border border-line bg-canvas/85 p-4 md:mt-7 md:flex md:items-center md:gap-7 md:rounded-[18px] md:px-[26px] md:py-[18px]">
            <p className="text-xs font-bold tracking-[0.14em] whitespace-nowrap text-ink-subtle uppercase">
              {copy.audienceLabel}
            </p>
            <span aria-hidden="true" className="h-[22px] w-px bg-divider max-md:hidden" />
            <p className="mt-2 font-display text-[15px] leading-[1.45] font-bold text-primary md:hidden">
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
