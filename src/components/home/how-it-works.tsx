import { homeContent } from "@content/pages/home";
import { SectionEyebrow } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";
import { BandTitle, PhotoBand } from "./photo-band";

const copy = homeContent.how;

/**
 * "How it works": four numbered steps, one column on phones, two on tablets and four from `lg`. The
 * first step's rule is cyan, as the place to start.
 */
export function HowItWorks() {
  return (
    <PhotoBand
      labelledBy="how-title"
      image={copy.image}
      className="py-16 md:py-[88px] lg:py-[110px]"
    >
      <div className="md:text-center">
        <SectionEyebrow className="md:justify-center">{copy.eyebrow}</SectionEyebrow>
        <BandTitle
          id="how-title"
          title={copy.title}
          accent={copy.accent}
          className="mt-3.5 lg:mt-4"
        />
      </div>
      <ol className="motion-stagger mt-6 grid gap-5 md:grid-cols-2 md:gap-7 lg:mt-[34px] lg:grid-cols-4 lg:gap-8">
        {copy.steps.map((step, index) => (
          <li
            key={step.title}
            className={cn(
              "border-t-2 pt-4 md:pt-5 lg:pt-[22px]",
              index === 0 ? "border-accent" : "border-divider",
            )}
          >
            <span
              aria-hidden="true"
              className="font-accent text-2xl leading-none font-normal text-accent italic md:text-[28px] lg:text-[30px]"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-2.5 font-display text-[17px] font-bold text-primary md:text-lg lg:mt-3">
              <span className="sr-only">Step {index + 1}: </span>
              {step.title}
            </h3>
            <p className="mt-[5px] text-[14.5px] leading-[1.55] text-ink-muted md:text-[15.5px] lg:mt-1.5 lg:text-[15px] lg:leading-[1.6]">
              {step.body}
            </p>
          </li>
        ))}
      </ol>
    </PhotoBand>
  );
}
