import { aboutContent } from "@content/pages/about";
import type { Metadata } from "next";
import { CtaBand } from "@/components/layout/cta-band";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { fill } from "@/lib/content/tokens";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return pageMetadata({ title: "About us", description: fill(aboutContent.intro), path: "/about" });
}

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title={fill(aboutContent.title)}
        description={fill(aboutContent.intro)}
        breadcrumbs={[{ label: "About", href: "/about" }]}
      />
      <Container className="grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="max-w-3xl space-y-10">
          {aboutContent.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-2xl font-bold text-ink">{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-4 leading-relaxed text-ink-muted">
                  {fill(paragraph)}
                </p>
              ))}
            </section>
          ))}
        </div>
        <aside className="self-start rounded-card bg-surface p-6">
          <h2 className="text-lg font-bold text-ink">{aboutContent.values.title}</h2>
          <ul className="mt-5 space-y-5">
            {aboutContent.values.items.map((item) => (
              <li key={item.title} className="flex gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Icon name={item.icon} className="size-4" />
                </span>
                <div>
                  <p className="font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-sm text-ink-muted">{fill(item.body)}</p>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </Container>
      <CtaBand
        title="Let's source your next batch"
        body="Browse the catalogue and build your quote list, or tell us what you need."
        primary={{ label: "Browse products", href: "/products" }}
        secondary={{ label: "Contact us", href: "/contact" }}
      />
    </>
  );
}
