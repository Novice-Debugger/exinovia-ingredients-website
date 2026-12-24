import { homeContent } from "@content/pages/home";
import { Icon } from "@/components/ui/icon";
import { SectionEyebrow } from "@/components/ui/section-heading";
import { BandAccent, PhotoBand } from "./photo-band";

const copy = homeContent.industries;

/**
 * "Industries we serve": the eight industries as a ruled grid, two columns on phones and tablets and
 * four from `lg`. Display only: industries have no pages, so the names are not links.
 */
export function IndustriesServed() {
  return (
    <PhotoBand
      labelledBy="industries-title"
      image={copy.image}
      tone="surface"
      className="py-16 md:py-[88px] lg:py-[110px]"
      cardClassName="lg:pt-11 lg:pb-9"
      cardPaddingX="lg:px-12"
    >
      <div className="lg:grid lg:grid-cols-2 lg:items-end lg:gap-12 xl:gap-16">
        <div>
          <SectionEyebrow>{copy.eyebrow}</SectionEyebrow>
          <h2
            id="industries-title"
            className="mt-3.5 font-display text-[26px] leading-[1.15] font-bold tracking-[-0.015em] text-wrap text-primary md:text-[32px] lg:mt-4 lg:text-[36px] lg:leading-[1.12]"
          >
            {copy.title} {/* Phones and tablets: "pharma, food and beyond." is the accent line. */}
            <span className="max-lg:block max-lg:font-accent max-lg:font-normal max-lg:tracking-normal max-lg:text-teal max-lg:italic">
              {copy.middle} <BandAccent>{copy.accent}</BandAccent>
            </span>
          </h2>
        </div>
        <p className="mt-3 text-[15px] leading-[1.6] text-ink-muted md:text-base lg:mt-0 lg:max-w-[480px]">
          {copy.body}
        </p>
      </div>

      <ul className="motion-stagger mt-[22px] grid grid-cols-2 border-t border-line lg:mt-[30px] lg:grid-cols-4">
        {copy.items.map((item) => (
          <li
            key={item.title}
            className="flex items-center gap-2.5 border-b border-l border-line py-4 pr-2.5 pl-3 max-lg:odd:border-l-0 max-lg:odd:pl-0 md:py-5 lg:gap-3.5 lg:py-6 lg:pr-[18px] lg:pl-[18px] lg:[&:nth-child(4n+1)]:border-l-0 lg:[&:nth-child(4n+1)]:pl-0"
          >
            <Icon
              name={item.icon}
              strokeWidth={1.7}
              className="size-5 shrink-0 text-teal md:size-[22px] lg:size-6"
            />
            <span className="font-display text-sm leading-[1.3] font-semibold text-ink md:text-base lg:text-[15.5px] lg:leading-[1.35]">
              {item.title}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13.5px] leading-[1.6] text-ink-subtle md:text-[14.5px] lg:mt-6">
        {copy.note}
      </p>
    </PhotoBand>
  );
}
