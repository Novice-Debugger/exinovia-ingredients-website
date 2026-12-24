import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { SectionTitle } from "@/components/ui/section-heading";
import { Topo } from "@/components/ui/topo";
import { CATALOGUE_PATH } from "@/lib/catalog/links";

/**
 * "Ready to source?" panel closing the blog pages. On phones it runs edge to edge into the footer
 * (the negative bottom margin cancels the footer's top margin); from md it is an inset panel.
 */
export function SourceCta() {
  return (
    <div className="mt-12 max-md:-mb-[72px] md:mt-16 md:px-8">
      <section
        aria-labelledby="blog-cta-title"
        className="on-navy relative motion-rise overflow-hidden rounded-t-[28px] bg-navy-panel px-5 pt-7 pb-10 sm:px-8 md:rounded-[32px] md:px-10 md:py-10 lg:rounded-[40px] lg:bg-navy-panel-wide lg:px-[72px] lg:py-11"
      >
        <Topo name="hero-panel" mobile="hero-panel-mobile" className="opacity-10 lg:opacity-12" />
        <div className="relative md:flex md:items-center md:justify-between md:gap-10">
          <div>
            <SectionTitle
              id="blog-cta-title"
              title="Ready to source?"
              accent="Start from 1 kg."
              accentBreak="never"
              tone="dark"
              size="text-[24px] leading-[1.2] md:text-[28px] lg:text-[30px]"
            />
            <p className="mt-2 max-w-[640px] text-[15px] leading-[1.55] text-white/82 lg:text-[15.5px]">
              Browse the catalogue and add ingredients to one enquiry. From 1 kg for feasible
              ingredients.
            </p>
          </div>
          <Link
            href={CATALOGUE_PATH}
            className="mt-6 flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-[14px] bg-canvas px-[26px] text-[15px] font-bold text-primary transition-colors hover:bg-ice md:mt-0 md:rounded-full"
          >
            Browse Product Catalogue
            <Icon name="arrow-right" strokeWidth={2} className="size-[15px]" />
          </Link>
        </div>
      </section>
    </div>
  );
}
