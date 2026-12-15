import { brand } from "@content/brand";
import type { Metadata } from "next";
import { ClosingCta } from "@/components/home/closing-cta";
import { HomeHero } from "@/components/home/hero";
import { HomeFaq } from "@/components/home/home-faq";
import { HowItWorks } from "@/components/home/how-it-works";
import { IndustriesServed } from "@/components/home/industries-served";
import { WhyExinovia } from "@/components/home/why-exinovia";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ description: brand.oneLiner, path: "/" });

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <WhyExinovia />
      <IndustriesServed />
      <HowItWorks />
      <HomeFaq />
      <ClosingCta />
    </>
  );
}
