import { homeContent } from "@content/pages/home";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { enquiryLink } from "@/config/navigation";
import { BandTitle, PhotoBand } from "./photo-band";

const copy = homeContent.cta;

/**
 * Closing call to action: the enquiry and catalogue links beside the message on desktops, below it
 * on phones (stacked) and tablets (side by side).
 */
export function ClosingCta() {
  return (
    <PhotoBand
      labelledBy="cta-title"
      image={copy.image}
      short
      footerFlush
      className="py-16 md:py-[88px] lg:py-[110px]"
      cardClassName="lg:flex lg:items-center lg:justify-between lg:gap-10"
    >
      <div>
        <BandTitle
          id="cta-title"
          title={copy.title}
          accent={copy.accent}
          breakOnDesktop
          size="text-[26px] leading-[1.18] md:text-[32px] lg:text-[34px] lg:leading-[1.2]"
        />
        <p className="mt-3 text-[15px] leading-[1.6] text-ink-muted md:text-base lg:text-[16.5px]">
          {copy.body}
        </p>
      </div>
      <div className="mt-[22px] flex flex-col gap-2.5 md:flex-row lg:mt-0 lg:shrink-0 lg:flex-col lg:gap-3">
        <Link
          href={enquiryLink.href}
          className="inline-flex h-[50px] items-center justify-center gap-2.5 rounded-full bg-primary px-6 text-[15px] font-semibold text-white transition-colors hover:bg-primary-hover lg:h-[52px] lg:px-[26px] lg:text-[15.5px]"
        >
          {enquiryLink.label}
          <Icon name="arrow-right" strokeWidth={2} className="size-[18px]" />
        </Link>
        <Link
          href={copy.search.href}
          className="inline-flex h-[50px] items-center justify-center gap-2.5 rounded-full border-[1.5px] border-line-strong bg-canvas px-6 text-[15px] font-semibold text-primary transition-colors hover:border-primary lg:h-[52px] lg:px-[26px] lg:text-[15.5px]"
        >
          {copy.search.label}
          <Icon name="search" strokeWidth={2} className="size-[18px]" />
        </Link>
      </div>
    </PhotoBand>
  );
}
