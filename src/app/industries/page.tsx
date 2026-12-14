import { brand } from "@content/brand";
import { pageContent } from "@content/pages/pages";
import type { Metadata } from "next";
import { CtaBand } from "@/components/layout/cta-band";
import { PageHeader } from "@/components/layout/page-header";
import { Lifecycle } from "@/components/sections/lifecycle";
import { Container } from "@/components/ui/container";
import { EyebrowHeading } from "@/components/ui/eyebrow-heading";
import { Icon } from "@/components/ui/icon";
import { pageMetadata } from "@/lib/seo";

const copy = pageContent.industries;

export const metadata: Metadata = pageMetadata({
  title: copy.title,
  description: copy.description,
  path: "/industries",
});

export default function IndustriesPage() {
  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        breadcrumbs={[{ label: "Industries & customers", href: "/industries" }]}
      />

      <Container className="py-16">
        <EyebrowHeading eyebrow="Industries" title={copy.industriesTitle} className="mb-10" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {brand.industries.map((industry) => (
            <div key={industry.title} className="rounded-card border border-line p-6">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon name={industry.icon} className="size-5" />
              </span>
              <h3 className="mt-4 font-semibold text-ink">{industry.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{industry.body}</p>
            </div>
          ))}
        </div>
      </Container>

      <section className="bg-surface py-20">
        <Container>
          <EyebrowHeading eyebrow="Customers" title={copy.customersTitle} className="mb-10" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {brand.customers.map((customer) => (
              <div key={customer.title} className="rounded-card border border-line bg-canvas p-5">
                <Icon name={customer.icon} className="size-5 text-primary" />
                <h3 className="mt-4 font-semibold text-ink">{customer.title}</h3>
                <p className="mt-1 text-sm font-medium text-accent-strong">{customer.message}</p>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{customer.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <Container className="py-20">
        <EyebrowHeading eyebrow="Lifecycle" title={copy.lifecycleTitle} className="mb-12" />
        <Lifecycle stages={brand.lifecycle.stages} />
      </Container>

      <CtaBand
        title="Discuss your ingredient requirements"
        body="Whatever the stage or scale of your requirement, share the details and we will evaluate suitable options."
        primary={{ label: "Request a Quotation", href: "/quote" }}
        secondary={{ label: "Connect with Exinovia", href: "/contact" }}
      />
    </>
  );
}
