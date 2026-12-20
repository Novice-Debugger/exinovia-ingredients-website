import { homeContent } from "@content/pages/home";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { SectionEyebrow, SectionTitle } from "@/components/ui/section-heading";
import { Topo } from "@/components/ui/topo";
import { enquiryLink } from "@/config/navigation";
import { cn } from "@/lib/utils";

const copy = homeContent.how;

/**
 * "How it works": four steps on a timeline: vertical on phones, two rows of two on tablets and one
 * row from `xl`. The first step is highlighted and joined to the second by a solid line; the rest
 * of the line is dashed.
 */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="pt-12 lg:pt-24 lg:pb-[76px]">
      <Container size="wide">
        <div className="lg:grid lg:grid-cols-[1fr_470px] lg:items-end lg:gap-[72px]">
          <div>
            <SectionEyebrow>{copy.eyebrow}</SectionEyebrow>
            <SectionTitle
              id="how-title"
              title={copy.title}
              accent={copy.accent}
              className="mt-4 lg:mt-5"
            />
          </div>
          <p className="mt-3.5 text-[15px] leading-[1.55] text-ink-muted lg:mt-0 lg:mb-2 lg:text-[16.5px] lg:leading-[1.6]">
            {copy.body}
          </p>
        </div>

        <div className="relative mt-6 overflow-hidden rounded-t-[28px] bg-surface px-5 pt-6 pb-7 max-md:-mx-5 sm:max-md:-mx-8 sm:max-md:px-8 md:rounded-[32px] md:p-6 lg:mt-11 xl:-mx-10 xl:rounded-[48px] xl:px-10 xl:pt-11 xl:pb-8">
          <Topo name="how" mobile="how-mobile" className="opacity-75" />

          <ol className="relative md:grid md:grid-cols-2 md:gap-x-4 md:gap-y-[22px] xl:grid-cols-4 xl:gap-4">
            {/* Horizontal timeline from xl: dashed from the first circle to the last, solid from the
                first to the second. Circles are 52 px, so their centres sit 26 px in. */}
            <span
              aria-hidden="true"
              className="absolute top-[25px] right-[calc((100%-48px)/4-26px)] left-[26px] border-t-2 border-dashed border-rail max-xl:hidden"
            />
            <span
              aria-hidden="true"
              className="absolute top-[25px] left-[26px] w-[calc((100%-48px)/4+16px)] border-t-2 border-accent max-xl:hidden"
            />
            {copy.steps.map((step, index) => {
              const first = index === 0;
              const last = index === copy.steps.length - 1;
              return (
                <li
                  key={step.title}
                  className={cn(
                    "relative flex gap-3.5 md:flex-col md:items-start md:gap-0",
                    !last && "pb-3.5 md:pb-0",
                  )}
                >
                  {/* Vertical timeline below xl. */}
                  {!last && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-10 bottom-0 left-[19px] border-l-2 md:hidden",
                        first ? "border-accent" : "border-dashed border-rail",
                      )}
                    />
                  )}
                  {/* Tablets: a line from the first step of each row to the second. */}
                  {index % 2 === 0 && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-[19px] left-5 hidden w-[calc(100%+16px)] border-t-2 md:block xl:hidden",
                        first ? "border-accent" : "border-dashed border-rail",
                      )}
                    />
                  )}
                  <span
                    className={cn(
                      "relative z-1 flex size-10 shrink-0 items-center justify-center rounded-full border-2 font-display text-sm font-bold shadow-[0_0_0_4px_var(--color-surface)] xl:size-[52px] xl:text-[17px] xl:shadow-[0_0_0_6px_var(--color-surface)]",
                      first
                        ? "border-accent bg-accent text-white"
                        : "border-rail bg-canvas text-primary",
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <article
                    className={cn(
                      "min-w-0 flex-1 rounded-2xl border bg-canvas px-4 pt-4 pb-3.5 shadow-[0_12px_24px_-22px_rgb(32_75_138/0.55)] md:mt-[22px] md:flex md:min-h-[236px] md:w-full md:flex-col md:rounded-[22px] md:px-6 md:pt-6 md:pb-[22px] md:shadow-[0_22px_40px_-32px_rgb(32_75_138/0.5)]",
                      first ? "border-cyan-edge" : "border-line",
                    )}
                  >
                    {step.image && (
                      <Image
                        src={step.image}
                        alt=""
                        width={1774}
                        height={887}
                        sizes="(min-width: 80rem) 25vw, (min-width: 48rem) 50vw, 100vw"
                        className="mb-3 h-[110px] w-full rounded-xl object-cover md:mb-3.5 md:h-[130px] md:rounded-[14px]"
                      />
                    )}
                    <div className="flex items-center gap-2.5 md:block">
                      <Icon name={step.icon} className="size-5 shrink-0 text-teal md:hidden" />
                      <span className="hidden size-[46px] items-center justify-center rounded-[14px] bg-ice md:flex">
                        <Icon name={step.icon} className="size-[23px] text-primary" />
                      </span>
                      <h3 className="font-display text-base leading-[1.3] font-bold text-wrap text-primary md:mt-4 md:mb-2 md:text-[19px] md:leading-tight">
                        {step.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-sm leading-normal text-ink-muted md:mt-0 md:text-[14.5px] md:leading-[1.55]">
                      {step.body}
                    </p>
                    <ul className="mt-auto hidden flex-wrap gap-1.5 pt-4 md:flex">
                      {step.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-full bg-frost px-2.5 py-1 text-xs font-semibold text-chip-ink"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                  </article>
                </li>
              );
            })}
          </ol>

          {/* Tablets and desktops: a closing bar over a photo, with both actions. */}
          <div className="relative mt-[26px] hidden items-center justify-between gap-6 overflow-hidden rounded-[20px] border border-line bg-canvas py-[18px] pr-[18px] pl-7 md:flex">
            <Image
              src="/images/home/requirement-strip.webp"
              alt=""
              fill
              sizes="(min-width: 48rem) 100vw, 1px"
              className="object-cover"
            />
            <div className="relative">
              <p className="font-display text-lg font-bold text-primary">{copy.ready.title}</p>
              <p className="text-[14.5px] text-ink">{copy.ready.body}</p>
            </div>
            <div className="relative flex shrink-0 gap-2.5">
              <Link
                href={copy.search.href}
                className="inline-flex h-12 items-center rounded-full border-[1.5px] border-line-strong bg-canvas px-[22px] text-[15px] font-semibold text-primary transition-colors hover:border-primary"
              >
                {copy.search.label}
              </Link>
              <Link
                href={enquiryLink.href}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-[15px] font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                {enquiryLink.label}
                <Icon name="arrow-right" strokeWidth={2} className="size-[15px]" />
              </Link>
            </div>
          </div>

          {/* Phones and tablets: one main action, with search as a text link. */}
          <div className="relative mt-[22px] md:hidden">
            <Link
              href={enquiryLink.href}
              className="flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-primary text-[15.5px] font-semibold text-white"
            >
              {enquiryLink.label}
              <Icon name="arrow-right" strokeWidth={2} className="size-[15px]" />
            </Link>
            <Link
              href={copy.search.href}
              className="mt-3 block text-center text-sm font-semibold text-teal-text"
            >
              {copy.mobileSearchLabel}
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
