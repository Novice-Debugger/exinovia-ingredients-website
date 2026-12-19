import { brand } from "@content/brand";
import { pageContent } from "@content/pages/pages";
import { Compass, Eye, Target } from "lucide-react";
import type { Metadata } from "next";
import { CtaBand } from "@/components/layout/cta-band";
import { PageHeader } from "@/components/layout/page-header";
import { ThreeE } from "@/components/sections/three-e";
import { Container } from "@/components/ui/container";
import { EyebrowHeading } from "@/components/ui/eyebrow-heading";
import { Tabs } from "@/components/ui/tabs";
import { pageMetadata } from "@/lib/seo";

const copy = pageContent.about;

export const metadata: Metadata = pageMetadata({
  absoluteTitle: copy.seoTitle,
  description: copy.seoDescription,
  path: "/about",
});

/**
 * Two tabs, as the founder arranged them: (1) business philosophy, about Exinovia and purpose,
 * vision and mission; (2) our story and core values. The manifesto follows both.
 */
export default function AboutPage() {
  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
        breadcrumbs={[{ label: "About", href: "/about" }]}
      />

      <Container className="py-12">
        <Tabs
          label="About Exinovia"
          tabs={[
            { id: copy.tabs.company.id, label: copy.tabs.company.label, content: <CompanyTab /> },
            { id: copy.tabs.story.id, label: copy.tabs.story.label, content: <StoryTab /> },
          ]}
        />
      </Container>

      <ThreeE eyebrow={copy.manifestoEyebrow} subtitle={brand.tagline.description} />

      <Container className="max-w-3xl py-20 text-center">
        <div className="space-y-4 text-lg leading-relaxed text-ink-muted">
          {brand.manifesto.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <p className="mt-8 font-display text-2xl font-bold text-primary">{brand.tagline.text}</p>
      </Container>

      <CtaBand
        title="Discuss your ingredient requirements"
        body="Explore our ingredient portfolio, or connect with us to discuss your specific requirements."
        primary={{ label: "Explore Our Ingredients", href: "/ingredients" }}
        secondary={{ label: "Connect with Exinovia", href: "/contact" }}
      />
    </>
  );
}

/** Business philosophy, about Exinovia Ingredients, and purpose, vision and mission. */
function CompanyTab() {
  const foundation = [
    { icon: Compass, label: "Purpose", text: brand.purpose.statement },
    { icon: Eye, label: "Vision", text: brand.vision.statement },
    { icon: Target, label: "Mission", text: brand.mission.statement },
  ];
  return (
    <div className="divide-y divide-line">
      <section className="py-12">
        <EyebrowHeading eyebrow={copy.philosophyEyebrow} title="Requirements before restrictions" />
        <p className="mt-6 max-w-4xl text-lg leading-relaxed text-ink-muted">
          {brand.philosophy.statement}
        </p>
      </section>

      <section className="py-12">
        <EyebrowHeading eyebrow={copy.companyEyebrow} title={brand.corporateDescription.title} />
        <div className="mt-8 max-w-3xl space-y-5 text-lg leading-relaxed text-ink-muted">
          {brand.corporateDescription.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section className="pt-12">
        <EyebrowHeading
          eyebrow={copy.foundationEyebrow}
          title="Why we exist and where we are heading"
          className="mb-10"
        />
        <div className="grid gap-6 lg:grid-cols-3">
          {foundation.map(({ icon: IconComponent, label, text }) => (
            <div key={label} className="rounded-card border border-line p-6">
              <IconComponent className="size-6 text-primary" aria-hidden="true" />
              <h3 className="mt-4 text-xs font-semibold tracking-wide text-ink-subtle uppercase">
                {label}
              </h3>
              <p className="mt-2 leading-relaxed text-ink">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/** Our story and core values. */
function StoryTab() {
  return (
    <div className="divide-y divide-line">
      <section className="grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="max-w-3xl">
          <EyebrowHeading eyebrow={copy.storyEyebrow} title={brand.story.headline} />
          <div className="mt-8 space-y-5 leading-relaxed text-ink-muted">
            {brand.story.paragraphs.map((paragraph, index) => (
              <p
                key={paragraph}
                className={
                  index === brand.story.paragraphs.length - 1 ? "font-semibold text-ink" : undefined
                }
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
        <aside className="self-start rounded-card border-l-4 border-primary bg-primary-soft p-6">
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">
            Our central belief
          </p>
          <p className="mt-3 font-display text-xl leading-snug font-semibold text-ink">
            {brand.story.centralBelief}
          </p>
          <p className="mt-4 text-sm text-ink-muted">{brand.essence.statement}</p>
        </aside>
      </section>

      <section className="pt-12">
        <EyebrowHeading eyebrow={copy.valuesEyebrow} title={copy.valuesTitle} className="mb-10" />
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {brand.values.map((value, index) => (
            <li key={value.title} className="rounded-card border border-line bg-canvas p-6">
              <span className="font-display text-sm font-semibold text-accent-strong">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 font-semibold text-ink">{value.title}</h3>
              <p className="mt-1 text-sm font-medium text-primary">{value.principle}</p>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{value.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
