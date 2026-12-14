import { pageContent } from "@content/pages/pages";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { QuoteBuilder } from "@/components/quote/quote-builder";
import { CatalogueNotice } from "@/components/sections/catalogue-notice";
import { Container } from "@/components/ui/container";

const copy = pageContent.quote;

export const metadata: Metadata = {
  title: copy.title,
  description: copy.description,
  robots: { index: false, follow: true },
};

export default function QuotePage() {
  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        breadcrumbs={[{ label: "Request a Quotation", href: "/quote" }]}
      />
      <Container className="py-10 sm:py-12">
        <QuoteBuilder />
        <CatalogueNotice className="mt-10 max-w-3xl" />
      </Container>
    </>
  );
}
