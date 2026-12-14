import { faqContent } from "@content/pages/faq";
import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import { CtaBand } from "@/components/layout/cta-band";
import { PageHeader } from "@/components/layout/page-header";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/container";
import { fill } from "@/lib/content/tokens";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Frequently asked questions",
  description:
    "Quantities, packaging, quotations, custom sourcing, documentation, payment and delivery.",
  path: "/faq",
});

export default function FaqPage() {
  const items = faqContent.map((item) => ({ question: item.question, answer: fill(item.answer) }));
  return (
    <>
      <PageHeader
        title="Frequently asked questions"
        description="Answers to common questions about procuring ingredients from Exinovia Ingredients."
        breadcrumbs={[{ label: "FAQ", href: "/faq" }]}
      />
      <Container className="max-w-3xl py-12">
        <div className="space-y-3">
          {items.map((item) => (
            <details
              key={item.question}
              className="group rounded-card border border-line bg-canvas px-5 open:shadow-sm"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown
                  className="size-5 shrink-0 text-ink-subtle transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="pb-5 leading-relaxed text-ink-muted">{item.answer}</p>
            </details>
          ))}
        </div>
      </Container>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          })),
        }}
      />
      <CtaBand
        title="Discuss your ingredient requirements"
        body="Connect with us to discuss specific ingredients, grades, quantities or packaging."
        primary={{ label: "Connect with Exinovia", href: "/contact" }}
        secondary={{ label: "Explore Our Ingredients", href: "/products" }}
      />
    </>
  );
}
