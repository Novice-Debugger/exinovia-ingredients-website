import { homeContent } from "@content/pages/home";
import { Icon } from "@/components/ui/icon";
import { SectionEyebrow } from "@/components/ui/section-heading";
import { BandTitle, PhotoBand } from "./photo-band";

const copy = homeContent.why;

/** "Why Exinovia": three reasons beside the heading on desktops, below it on phones and tablets. */
export function WhyExinovia() {
  return (
    <PhotoBand
      labelledBy="why-title"
      image={copy.image}
      className="pt-12 pb-16 md:pt-[72px] md:pb-[88px] lg:pt-[100px] lg:pb-[110px]"
    >
      <div className="lg:grid lg:grid-cols-[minmax(0,340px)_1fr] lg:items-start lg:gap-12 xl:grid-cols-[400px_1fr] xl:gap-16">
        <div>
          <SectionEyebrow>{copy.eyebrow}</SectionEyebrow>
          <BandTitle
            id="why-title"
            title={copy.title}
            accent={copy.accent}
            className="mt-3.5 lg:mt-4"
          />
          <p className="mt-3 text-[15px] leading-[1.6] text-ink-muted md:text-base lg:mt-[18px] lg:max-w-[380px]">
            {copy.body}
          </p>
        </div>
        <ul className="motion-stagger mt-[22px] flex flex-col gap-[18px] lg:mt-0 lg:gap-[22px]">
          {copy.points.map((point) => (
            <li key={point.title} className="flex gap-3.5 lg:gap-[18px]">
              <span className="flex size-[42px] shrink-0 items-center justify-center rounded-full bg-ice lg:size-12">
                <Icon name={point.icon} strokeWidth={1.75} className="size-5 text-primary" />
              </span>
              <div>
                <h3 className="mt-px font-display text-[17px] leading-snug font-bold text-primary md:text-lg lg:mt-0.5 lg:text-[19px]">
                  {point.title}
                </h3>
                <p className="mt-1 text-[14.5px] leading-[1.55] text-ink-muted md:text-[15.5px] lg:mt-1.5 lg:leading-[1.6]">
                  {point.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </PhotoBand>
  );
}
