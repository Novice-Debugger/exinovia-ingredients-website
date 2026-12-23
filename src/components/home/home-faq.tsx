import { company } from "@content/company";
import { homeContent } from "@content/pages/home";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { SectionEyebrow } from "@/components/ui/section-heading";
import { Tabs } from "@/components/ui/tabs";
import type { FaqItem } from "@/lib/content/types";
import { telLink } from "@/lib/utils";
import { BandTitle, PhotoBand } from "./photo-band";

const copy = homeContent.faq;

/**
 * Home FAQ: three topics as tabs, each a ruled list of expandable answers (the first one open), and
 * a link to the full FAQ page. The team's phone and email sit under the heading on desktops and in a
 * pale box after the answers on phones and tablets.
 */
export function HomeFaq() {
  return (
    <PhotoBand
      labelledBy="faq-title"
      image={copy.image}
      tone="surface"
      className="py-16 md:py-[88px] lg:py-[110px]"
      cardClassName="lg:pb-10"
    >
      <div className="lg:grid lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:items-start lg:gap-12 xl:grid-cols-[340px_minmax(0,1fr)] xl:gap-16">
        <div>
          <SectionEyebrow>{copy.eyebrow}</SectionEyebrow>
          <BandTitle
            id="faq-title"
            title={copy.title}
            accent={copy.accent}
            breakOnDesktop
            className="mt-3.5 lg:mt-4"
          />
          <Contact className="mt-[22px] max-lg:hidden" />
        </div>

        <div className="mt-5 lg:mt-0">
          <Tabs
            label="FAQ topics"
            variant="pills"
            syncHash={false}
            panelClassName="mt-4 lg:mt-5"
            tabs={copy.tabs.map((tab) => ({
              id: tab.id,
              label: tab.label,
              shortLabel: tab.shortLabel,
              count: tab.items.length,
              content: <FaqList items={tab.items} />,
            }))}
          />
          <p className="mt-4 lg:mt-[22px]">
            <Link
              href={copy.seeAll.href}
              className="text-[15px] font-semibold text-teal-text hover:underline md:text-base lg:text-[15.5px]"
            >
              {copy.seeAll.label} <span aria-hidden="true">→</span>
            </Link>
          </p>
          <Contact className="mt-[22px] rounded-2xl bg-frost px-[18px] py-4 lg:hidden" />
        </div>
      </div>
    </PhotoBand>
  );
}

function Contact({ className }: { className?: string }) {
  return (
    <div className={className}>
      <p className="text-[14.5px] font-semibold text-ink md:text-[15.5px] lg:text-[15px]">
        {copy.contact}
      </p>
      <p className="mt-2 flex flex-wrap gap-x-[22px] gap-y-1.5 text-[14.5px] font-semibold text-ink-muted md:text-[15.5px] lg:mt-2.5 lg:flex-col lg:text-[15px]">
        <a
          href={telLink(company.contact.phone)}
          className="inline-flex items-center gap-2 hover:text-primary"
        >
          <Icon name="phone" strokeWidth={1.75} className="size-4 text-teal" />
          {company.contact.phone}
        </a>
        <a
          href={`mailto:${company.contact.email}`}
          className="inline-flex items-center gap-2 hover:text-primary"
        >
          <Icon name="mail" strokeWidth={1.75} className="size-4 text-teal" />
          {company.contact.email}
        </a>
      </p>
    </div>
  );
}

function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="border-t border-line">
      {items.map((item, index) => (
        <details key={item.question} open={index === 0} className="group border-b border-line">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 md:py-5 lg:items-center lg:gap-6 lg:py-6 [&::-webkit-details-marker]:hidden">
            <h3 className="font-display text-base leading-[1.4] font-semibold text-wrap text-ink transition-colors group-hover:text-primary md:text-[17px] lg:text-lg">
              {item.question}
            </h3>
            {/* Plus, turning into a minus while the answer is open. */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              className="mt-px size-[18px] shrink-0 text-teal lg:mt-0 lg:size-5"
            >
              <path d="M5 12h14" />
              <path
                d="M12 5v14"
                className="origin-center transition-transform duration-200 [transform-box:fill-box] group-open:scale-y-0"
              />
            </svg>
          </summary>
          <p className="-mt-1 pb-[18px] text-[14.5px] leading-[1.6] text-ink-muted md:pb-[22px] md:text-[15.5px] lg:-mt-1.5 lg:pr-[60px] lg:pb-[26px] lg:text-base lg:leading-[1.65]">
            {item.answer}
          </p>
        </details>
      ))}
    </div>
  );
}
