import { faqPage } from "@content/pages/faq";
import type { Metadata } from "next";
import { ClosingCta } from "@/components/home/closing-cta";
import { ContactCard } from "@/components/info/contact-card";
import { InfoBand } from "@/components/info/info-band";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/container";
import { fill } from "@/lib/content/tokens";
import { faqJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Frequently asked questions",
  description: faqPage.description,
  path: "/faq",
});

export default function FaqPage() {
  const groups = faqPage.groups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({ question: item.question, answer: fill(item.answer) })),
  }));

  return (
    <>
      <InfoBand
        id="faq-title"
        crumbs={[{ label: "FAQs", href: "/faq" }]}
        eyebrow="FAQ"
        title={faqPage.title}
        accent={faqPage.accent}
        intro={<p>{faqPage.intro}</p>}
      />

      <Container
        size="wide"
        className="mt-8 lg:mt-14 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-12 xl:grid-cols-[340px_minmax(0,1fr)] xl:gap-[72px]"
      >
        <aside className="lg:sticky lg:top-[124px]">
          <nav aria-label="FAQ topics">
            <h2 className="text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">
              Topics
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2 lg:flex-col lg:gap-1">
              {groups.map((group) => (
                <li key={group.id}>
                  <a
                    href={`#${group.id}`}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-canvas px-4 text-sm font-semibold text-primary transition-colors hover:border-cyan-edge hover:text-teal-text lg:h-auto lg:rounded-xl lg:border-transparent lg:bg-transparent lg:px-3 lg:py-2 lg:text-[15px] lg:hover:bg-surface"
                  >
                    {group.title}
                    <span className="rounded-full bg-haze px-2 py-0.5 text-xs font-bold text-chip-ink">
                      {group.items.length}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ContactCard className="mt-8 max-lg:hidden" />
        </aside>

        <div className="mt-8 space-y-10 lg:mt-0 lg:space-y-12">
          {groups.map((group) => (
            <section
              key={group.id}
              id={group.id}
              aria-labelledby={`${group.id}-title`}
              className="motion-rise scroll-mt-28"
            >
              <h2
                id={`${group.id}-title`}
                className="font-display text-[1.375rem] leading-[1.2] font-bold tracking-[-0.01em] text-primary lg:text-[1.625rem]"
              >
                {group.title}
              </h2>
              <div className="mt-4 flex flex-col gap-2.5 lg:mt-5">
                {group.items.map((item) => (
                  <details
                    key={item.question}
                    className="group rounded-[18px] border border-line bg-canvas shadow-[0_14px_30px_-28px_rgb(32_75_138/0.6)] open:border-cyan-edge"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-[18px] py-[18px] lg:px-[22px] lg:py-5 [&::-webkit-details-marker]:hidden">
                      <h3 className="font-display text-base leading-[1.35] font-bold text-wrap text-primary transition-colors group-hover:text-teal-text lg:text-[16.5px]">
                        {item.question}
                      </h3>
                      <span
                        aria-hidden="true"
                        className="relative size-[30px] shrink-0 rounded-full bg-ice"
                      >
                        <span className="absolute inset-x-[9px] top-[14px] h-0.5 rounded-full bg-teal" />
                        <span className="absolute inset-y-[9px] left-[14px] w-0.5 rounded-full bg-teal transition-transform duration-200 group-open:scale-y-0" />
                      </span>
                    </summary>
                    <p className="px-[18px] pb-[18px] text-[15px] leading-[1.6] text-ink-muted lg:px-[22px] lg:pb-5">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          ))}
          <ContactCard className="lg:hidden" />
        </div>
      </Container>

      <JsonLd data={faqJsonLd(groups.flatMap((group) => group.items))} />
      <ClosingCta />
    </>
  );
}
