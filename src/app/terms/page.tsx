import { termsContent } from "@content/pages/terms";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { fill } from "@/lib/content/tokens";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: termsContent.title,
  description: "Terms for using this website and submitting enquiries.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <>
      <PageHeader
        title={termsContent.title}
        description={termsContent.lastUpdated}
        breadcrumbs={[{ label: "Terms of use", href: "/terms" }]}
      />
      <Container className="max-w-3xl space-y-8 py-12">
        {termsContent.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-xl font-bold text-ink">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3 leading-relaxed text-ink-muted">
                {fill(paragraph)}
              </p>
            ))}
          </section>
        ))}
      </Container>
    </>
  );
}
