import { enquiryPage as copy } from "@content/pages/enquiry-contact";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import { QuoteEnquiry } from "@/components/enquiry/quote-enquiry";
import { Icon } from "@/components/ui/icon";
import { getCatalog } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  absoluteTitle: copy.seoTitle,
  description: copy.seoDescription,
  path: "/quote",
});

/** "Send an enquiry": every ingredient in the customer's enquiry list, sent as one enquiry (RF02). */
export default function SendEnquiryPage() {
  const catalogue = getCatalog().products.map(({ slug, name, inci, cas }) => ({
    slug,
    name,
    ...(inci ? { inci } : {}),
    ...(cas ? { cas } : {}),
  }));
  return <QuoteEnquiry catalogue={catalogue} hero={<Hero />} />;
}

/** Navy band joined to the header, brightening to cyan at the top right. On phones only for screen readers. */
function Hero() {
  return (
    <section
      aria-labelledby="enquiry-title"
      className="on-navy relative mx-4 rounded-b-[28px] bg-[radial-gradient(circle_at_100%_0%,rgb(33_168_193/0.95)_0%,rgb(33_168_193/0.6)_18%,rgb(33_168_193/0.22)_36%,rgb(33_168_193/0)_55%),linear-gradient(90deg,#204b8a_0%,#1f5190_55%,#1c5f98_100%)] px-6 pt-5 pb-8 text-white sm:mx-8 lg:rounded-b-[40px] lg:px-12 lg:pt-[26px] lg:pb-10"
    >
      <Breadcrumbs tone="dark" items={[{ label: copy.breadcrumb, href: "/quote" }]} />
      <h1
        id="enquiry-title"
        className="mt-4 text-[34px] leading-[1.15] font-bold tracking-[-0.02em] text-white lg:mt-5 lg:text-[42px]"
      >
        {copy.title}{" "}
        <span className="font-accent font-light tracking-normal text-cyan-light italic">
          {copy.titleAccent}
        </span>
      </h1>
      <p className="mt-3 max-w-[720px] text-base leading-[1.6] text-white/85 lg:text-[16.5px]">
        {copy.intro}
      </p>
      <ul className="mt-[18px] flex flex-wrap gap-2.5">
        {copy.badges.map((badge) => (
          <li
            key={badge}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-3.5 py-[7px] text-[13.5px] font-semibold text-primary"
          >
            <Icon name="check" strokeWidth={2.2} className="size-3.5 shrink-0 text-teal" />
            {badge}
          </li>
        ))}
      </ul>
    </section>
  );
}
