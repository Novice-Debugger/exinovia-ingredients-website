import { brand } from "@content/brand";
import { pageContent } from "@content/pages/pages";
import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { EnquiryForm } from "@/components/enquiry/enquiry-form";
import { CtaBand } from "@/components/layout/cta-band";
import { PageHeader } from "@/components/layout/page-header";
import { Differentiators } from "@/components/sections/differentiators";
import { Lifecycle } from "@/components/sections/lifecycle";
import { ProcessSteps } from "@/components/sections/process-steps";
import { Container } from "@/components/ui/container";
import { EyebrowHeading } from "@/components/ui/eyebrow-heading";
import { pageMetadata } from "@/lib/seo";

const copy = pageContent.approach;

export const metadata: Metadata = pageMetadata({
  title: copy.title,
  description: copy.description,
  path: "/approach",
});

export default function ApproachPage() {
  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        breadcrumbs={[{ label: "How we work", href: "/approach" }]}
      >
        <p className="mt-6 font-display text-lg font-semibold text-primary">
          {brand.promise.narrative}
        </p>
      </PageHeader>

      <Container className="py-16">
        <EyebrowHeading
          eyebrow="Our process"
          title={copy.processTitle}
          subtitle={brand.philosophy.statement}
          className="mb-10"
        />
        <ProcessSteps steps={brand.approach.steps} />
        <p className="mt-6 flex max-w-3xl gap-2 text-sm leading-relaxed text-ink-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          {brand.responsibleFlexibility}
        </p>
      </Container>

      <Container className="py-12">
        <EyebrowHeading
          eyebrow="Differentiation"
          title={copy.differentiatorsTitle}
          className="mb-10"
        />
        <Differentiators items={brand.differentiators} />
      </Container>

      <section className="mt-12 bg-surface py-20">
        <Container>
          <EyebrowHeading eyebrow="Lifecycle" title={copy.lifecycleTitle} className="mb-12" />
          <Lifecycle stages={brand.lifecycle.stages} />
        </Container>
      </section>

      <Container className="py-20">
        <EyebrowHeading
          eyebrow={copy.charterEyebrow}
          title={copy.charterTitle}
          subtitle={brand.charter.intro}
          className="mb-10"
        />
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {brand.charter.items.map((item, index) => (
            <li key={item.title} className="rounded-card border border-line p-6">
              <span className="font-display text-sm font-semibold text-accent-strong">
                {index + 1}.
              </span>
              <h3 className="mt-1 font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-3xl leading-relaxed text-ink-muted">{brand.charter.closing}</p>
      </Container>

      <section id="samples" className="bg-surface py-20">
        <Container className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <EyebrowHeading
            eyebrow={copy.sampleEyebrow}
            title={copy.sampleTitle}
            subtitle={copy.sampleBody}
          />
          <div className="rounded-card border border-line bg-canvas p-5 shadow-card sm:p-8">
            <EnquiryForm kind="sample" />
          </div>
        </Container>
      </section>

      <CtaBand
        title="Share your requirement"
        body="Tell us the ingredient, grade, quantity and packaging you need, and we will evaluate suitable options."
        primary={{ label: "Request a Quotation", href: "/quote" }}
        secondary={{ label: "Explore Custom Sourcing", href: "/custom-sourcing" }}
      />
    </>
  );
}
