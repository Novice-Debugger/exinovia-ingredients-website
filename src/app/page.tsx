import { homeContent } from "@content/pages/home";
import type { Metadata } from "next";
import { ClosingCta } from "@/components/home/closing-cta";
import { HomeHero } from "@/components/home/hero";
import { HomeFaq } from "@/components/home/home-faq";
import { HowItWorks } from "@/components/home/how-it-works";
import { IndustriesServed } from "@/components/home/industries-served";
import { WhyExinovia } from "@/components/home/why-exinovia";
import { JsonLd } from "@/components/seo/json-ld";
import { faqJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  absoluteTitle: homeContent.seo.title,
  description: homeContent.seo.description,
  path: "/",
});

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <WhyExinovia />
      <IndustriesServed />
      <HowItWorks />
      <HomeFaq />
      <ClosingCta />
      <JsonLd data={faqJsonLd(homeContent.faq.tabs.flatMap((tab) => tab.items))} />
    </>
  );
}
