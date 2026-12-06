import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { QuoteBuilder } from "@/components/quote/quote-builder";
import { Container } from "@/components/ui/container";
import { quoteConfig } from "@/config/quote";

export const metadata: Metadata = {
  title: "Your quote list",
  description: "Review your selected ingredients and request a free quote.",
  robots: { index: false, follow: true },
};

export default function QuotePage() {
  return (
    <>
      <PageHeader
        title="Request a quote"
        description={`Check grades and quantities (any amount from ${quoteConfig.minimumOrderLabel}), add your details and send. It's free and there's no obligation.`}
        breadcrumbs={[{ label: "Quote list", href: "/quote" }]}
      />
      <Container className="py-10 sm:py-12">
        <QuoteBuilder />
      </Container>
    </>
  );
}
