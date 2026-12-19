import { pageContent } from "@content/pages/pages";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { pageMetadata } from "@/lib/seo";

const copy = pageContent.articles;

// Kept out of search engines and the sitemap until the first articles are published.
export const metadata: Metadata = {
  ...pageMetadata({ title: copy.title, description: copy.description, path: "/blogs" }),
  robots: { index: false },
};

export default function ArticlesPage() {
  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        breadcrumbs={[{ label: copy.title, href: "/blogs" }]}
      />
      <Container className="py-16">
        <div className="rounded-card border border-line bg-surface p-8 sm:p-12">
          <h2 className="text-2xl font-bold text-primary">{copy.comingSoon.title}</h2>
          <p className="mt-2 max-w-xl text-ink-muted">{copy.comingSoon.body}</p>
          <ButtonLink href="/ingredients" className="mt-6">
            Browse the catalogue <ArrowRight className="size-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      </Container>
    </>
  );
}
