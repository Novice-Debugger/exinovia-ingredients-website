import { brand } from "@content/brand";
import { pageContent } from "@content/pages/pages";
import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { EnquiryForm } from "@/components/enquiry/enquiry-form";
import { SourcingFormFromUrl } from "@/components/enquiry/prefilled-forms";
import { PageHeader } from "@/components/layout/page-header";
import { ProcessSteps } from "@/components/sections/process-steps";
import { Container } from "@/components/ui/container";
import { pageMetadata } from "@/lib/seo";

const copy = pageContent.customSourcing;

export const metadata: Metadata = pageMetadata({
  title: copy.title,
  description: copy.description,
  path: "/custom-sourcing",
});

export default function CustomSourcingPage() {
  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        breadcrumbs={[{ label: "Custom sourcing", href: "/custom-sourcing" }]}
      />
      <Container className="py-16">
        <h2 className="mb-8 text-2xl font-bold text-ink">{copy.stepsTitle}</h2>
        <ProcessSteps steps={copy.steps} className="lg:grid-cols-4" />
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-ink-muted">
          {brand.responsibleFlexibility}
        </p>
      </Container>
      <Container className="grid gap-12 pb-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <h2 className="text-xl font-bold text-ink">What to include</h2>
          <ul className="mt-5 space-y-3">
            {brand.enquiryChecklist.map((item) => (
              <li key={item} className="flex gap-2.5 text-sm text-ink">
                <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                {item}
              </li>
            ))}
            <li className="flex gap-2.5 text-sm text-ink">
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              Intended application and any documentation required
            </li>
          </ul>
          <p className="mt-8 text-sm leading-relaxed text-ink-muted">
            Ingredients of the same name from different sources are not presumed equivalent. Where
            relevant, we recommend appropriate evaluation before commercial use.
          </p>
        </div>
        <div className="rounded-card border border-line p-6 shadow-card sm:p-8">
          <h2 className="text-xl font-bold text-ink">{copy.formTitle}</h2>
          <p className="mt-1 mb-6 text-sm text-ink-muted">{copy.formIntro}</p>
          <Suspense fallback={<EnquiryForm kind="sourcing" />}>
            <SourcingFormFromUrl />
          </Suspense>
        </div>
      </Container>
    </>
  );
}
