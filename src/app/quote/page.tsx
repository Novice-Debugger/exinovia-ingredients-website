import { pageContent } from "@content/pages/pages";
import type { Metadata } from "next";
import { Suspense } from "react";
import { EnquiryForm } from "@/components/enquiry/enquiry-form";
import { RequirementsFormFromUrl } from "@/components/enquiry/prefilled-forms";
import { PageHeader } from "@/components/layout/page-header";
import { CatalogueNotice } from "@/components/sections/catalogue-notice";
import { Container } from "@/components/ui/container";
import { getCatalog } from "@/lib/catalog";

const copy = pageContent.quote;

export const metadata: Metadata = {
  title: copy.title,
  description: copy.description,
  alternates: { canonical: "/quote" },
};

/** Blueprint RF02: several ingredients in one enquiry, as rows and/or a pasted list. */
export default function SubmitRequirementsPage() {
  const catalogue = getCatalog().products.map(({ slug, name }) => ({ slug, name }));
  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        breadcrumbs={[{ label: copy.title, href: "/quote" }]}
      />
      <Container className="grid gap-10 py-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="rounded-card border border-line bg-canvas p-5 shadow-card sm:p-8">
          <h2 className="mb-6 text-xl font-bold text-ink">{copy.formTitle}</h2>
          <Suspense fallback={<EnquiryForm kind="requirements" catalogue={catalogue} />}>
            <RequirementsFormFromUrl catalogue={catalogue} />
          </Suspense>
        </div>
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-card bg-surface p-5">
            <h2 className="font-semibold text-ink">{copy.asideTitle}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink-muted">
              {copy.asidePoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
          <CatalogueNotice />
        </aside>
      </Container>
    </>
  );
}
