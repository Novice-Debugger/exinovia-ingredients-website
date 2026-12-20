import { company } from "@content/company";
import { homeContent } from "@content/pages/home";
import Image from "next/image";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { SectionEyebrow, SectionTitle } from "@/components/ui/section-heading";
import { Tabs } from "@/components/ui/tabs";
import { Topo } from "@/components/ui/topo";
import type { FaqItem } from "@/lib/content/types";
import { telLink } from "@/lib/utils";

const copy = homeContent.faq;

/** Home FAQ: three topics as tabs, each a list of expandable answers (the first one open). */
export function HomeFaq() {
  return (
    <section aria-labelledby="faq-title" className="pt-12 lg:pt-24">
      <Container
        size="wide"
        className="lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-10 xl:grid-cols-[430px_minmax(0,1fr)] xl:gap-[72px]"
      >
        <div className="lg:sticky lg:top-[124px]">
          <SectionEyebrow>
            <span className="md:hidden">{copy.mobileEyebrow}</span>
            <span className="max-md:hidden">{copy.eyebrow}</span>
          </SectionEyebrow>
          <SectionTitle
            id="faq-title"
            title={copy.title}
            accent={copy.accent}
            accentBreak="lg"
            className="mt-4 lg:mt-5"
          />
          <p className="mt-3 text-[15px] leading-[1.55] text-ink-muted md:hidden">
            {copy.mobileBody}
          </p>
          <p className="mt-5 text-[16.5px] leading-[1.6] text-ink-muted max-md:hidden">
            {copy.body}
          </p>

          <div className="relative mt-7 overflow-hidden rounded-[22px] bg-surface p-6 max-md:hidden">
            <Topo name="faq-card" className="opacity-75" />
            <Image
              src="/images/home/faq-contact.webp"
              alt=""
              width={2124}
              height={740}
              sizes="(min-width: 80rem) 430px, (min-width: 64rem) 300px, 100vw"
              className="relative -mx-6 -mt-6 mb-5 h-[150px] w-[calc(100%+48px)] max-w-none rounded-t-[20px] object-cover"
            />
            <div className="relative">
              <p className="font-display text-[17px] font-bold text-primary">
                {copy.contact.title}
              </p>
              <p className="mt-1 text-[14.5px] text-ink-subtle">{copy.contact.body}</p>
              <div className="mt-4 flex flex-col items-start gap-2.5 text-[15px] font-semibold text-primary">
                <a
                  href={telLink(company.contact.phone)}
                  className="inline-flex items-center gap-2.5 hover:text-teal"
                >
                  <Icon name="phone" strokeWidth={1.75} className="size-[18px] text-teal" />
                  {company.contact.phone}
                </a>
                <a
                  href={`mailto:${company.contact.email}`}
                  className="inline-flex items-center gap-2.5 hover:text-teal"
                >
                  <Icon name="mail" strokeWidth={1.75} className="size-[18px] text-teal" />
                  {company.contact.email}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 lg:mt-0">
          <Tabs
            label="FAQ topics"
            variant="pills"
            syncHash={false}
            panelClassName="mt-5 min-h-[470px] md:min-h-[384px]"
            tabs={copy.tabs.map((tab) => ({
              id: tab.id,
              label: tab.label,
              shortLabel: tab.shortLabel,
              count: tab.items.length,
              content: <FaqList items={tab.items} />,
            }))}
          />
        </div>
      </Container>
    </section>
  );
}

function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item, index) => (
        <details
          key={item.question}
          open={index === 0}
          className="group rounded-[18px] border border-line bg-canvas shadow-[0_14px_30px_-28px_rgb(32_75_138/0.6)] open:border-cyan-edge"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-[18px] py-[18px] lg:px-[22px] lg:py-5 [&::-webkit-details-marker]:hidden">
            <h3 className="font-display text-base leading-[1.35] font-bold text-wrap text-primary transition-colors group-hover:text-teal lg:text-[16.5px]">
              {item.question}
            </h3>
            <span aria-hidden="true" className="relative size-[30px] shrink-0 rounded-full bg-ice">
              <span className="absolute inset-x-[9px] top-[14px] h-0.5 rounded-full bg-teal" />
              <span className="absolute inset-y-[9px] left-[14px] w-0.5 rounded-full bg-teal transition-transform duration-200 group-open:scale-y-0" />
            </span>
          </summary>
          <p className="px-[18px] pb-[18px] text-sm leading-[1.6] text-ink-muted lg:px-[22px] lg:pb-5">
            {item.answer}
          </p>
        </details>
      ))}
    </div>
  );
}
