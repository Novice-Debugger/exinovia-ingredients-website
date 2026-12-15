import { company } from "@content/company";
import { homeContent } from "@content/pages/home";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { SectionTitle } from "@/components/ui/section-heading";
import { Topo } from "@/components/ui/topo";
import { enquiryLink } from "@/config/navigation";
import { telLink } from "@/lib/utils";

const copy = homeContent.cta;

/**
 * Closing call to action on a navy panel. On phones it runs edge to edge straight into the footer
 * (the negative bottom margin cancels the footer's top margin); from lg it is an inset panel.
 */
export function ClosingCta() {
  return (
    <div className="mt-10 max-lg:-mb-16 lg:mt-24 lg:px-8">
      <section
        aria-labelledby="cta-title"
        className="relative mx-auto max-w-[1376px] overflow-hidden rounded-t-[28px] bg-navy-panel px-5 pt-10 pb-9 sm:px-8 lg:rounded-[48px] lg:bg-navy-panel-wide lg:px-20 lg:py-[72px]"
      >
        <Topo
          name="hero-panel"
          mobile="hero-panel-mobile"
          className="opacity-10 lg:opacity-[0.12]"
        />
        <div
          aria-hidden="true"
          className="absolute -top-40 -right-30 hidden size-[520px] rounded-full bg-cyan-glow lg:block"
        />
        <div className="relative lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12">
          <div>
            <SectionTitle
              id="cta-title"
              title={copy.title}
              accent={copy.accent}
              tone="dark"
              size="text-[1.75rem] leading-[1.18] lg:text-[2.75rem] lg:leading-[1.12]"
            />
            <p className="mt-3.5 text-[15px] leading-[1.55] text-white/82 lg:hidden">
              {copy.mobileBody}
            </p>
            <p className="mt-[18px] max-w-[620px] text-[17px] leading-[1.6] text-white/82 max-lg:hidden">
              {copy.body}
            </p>
          </div>

          <div className="mt-6 lg:mt-0 lg:flex lg:min-w-[260px] lg:flex-col lg:gap-3">
            <Link
              href={enquiryLink.href}
              className="flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-canvas px-7 text-[15.5px] font-bold text-primary transition-colors hover:bg-ice lg:h-[54px] lg:rounded-full lg:text-base"
            >
              {enquiryLink.label}
              <Icon name="arrow-right" strokeWidth={2} className="size-[15px] lg:size-4" />
            </Link>
            <Link
              href={copy.search.href}
              className="hidden h-[54px] items-center justify-center rounded-full border-[1.5px] border-white/45 px-7 text-base font-semibold text-white transition-colors hover:bg-white/12 lg:flex"
            >
              {copy.search.label}
            </Link>
            <div className="mt-3 grid grid-cols-2 gap-2.5 lg:hidden">
              <a
                href={telLink(company.contact.phone)}
                className="flex h-12 items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-white/40 text-[14.5px] font-semibold text-white"
              >
                <Icon name="phone" strokeWidth={1.75} className="size-[17px]" /> Call
              </a>
              <a
                href={`mailto:${company.contact.email}`}
                className="flex h-12 items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-white/40 text-[14.5px] font-semibold text-white"
              >
                <Icon name="mail" strokeWidth={1.75} className="size-[17px]" /> Email
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
