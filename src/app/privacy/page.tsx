import { privacyContent } from "@content/pages/privacy";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { fill } from "@/lib/content/tokens";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: privacyContent.title,
  description: "How we handle the information you share with us.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        title={privacyContent.title}
        description={`Last updated ${privacyContent.lastUpdated}`}
        breadcrumbs={[{ label: "Privacy", href: "/privacy" }]}
      />
      <Container className="max-w-3xl space-y-8 py-12">
        {privacyContent.sections.map((section) => (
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
