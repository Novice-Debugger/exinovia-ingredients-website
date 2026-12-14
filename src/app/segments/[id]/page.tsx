import { pageContent } from "@content/pages/pages";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IngredientList } from "@/components/catalog/ingredient-list";
import { SegmentEyebrow } from "@/components/catalog/segment-eyebrow";
import { CtaBand } from "@/components/layout/cta-band";
import { PageHeader } from "@/components/layout/page-header";
import { CatalogueCapabilities } from "@/components/sections/catalogue-capabilities";
import { CatalogueNotice } from "@/components/sections/catalogue-notice";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { getCatalog } from "@/lib/catalog";
import type { Segment } from "@/lib/catalog/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { toListing } from "@/lib/catalog/view-models";
import { interpolate } from "@/lib/content/interpolate";
import { pageMetadata } from "@/lib/seo";

type Params = PageProps<"/segments/[id]">["params"];

async function resolveSegment(params: Params) {
  const { id } = await params;
  const segment = getCatalog().getSegment(id);
  if (!segment) notFound();
  return segment;
}

export function generateStaticParams() {
  return getCatalog().segments.map((segment) => ({ id: segment.id }));
}

export async function generateMetadata({ params }: PageProps<"/segments/[id]">): Promise<Metadata> {
  const segment = await resolveSegment(params);
  return pageMetadata({
    title: segment.name,
    description: `${segment.summary} ${segment.description} Explore ${segment.productCount} ingredients from Exinovia Ingredients.`,
    path: segmentHref(segment),
  });
}

/**
 * One of the six portfolio categories (Blueprint WS06 category content): introduction, every
 * ingredient with search (and data-driven filters where configured), capabilities and the sourcing
 * invitation. There is no sub-level: customers go from here straight to an ingredient.
 *
 * Every segment is prerendered, so the page renders in one pass with no Suspense fallbacks: a
 * header skeleton revealed after first paint made the page jump on phones (CLS).
 */
export const instant = false;

export default async function SegmentPage({ params }: PageProps<"/segments/[id]">) {
  const segment = await resolveSegment(params);
  return (
    <>
      <SegmentHeader segment={segment} />
      <Container className="py-12">
        <section aria-labelledby="segment-ingredients">
          <h2 id="segment-ingredients" className="mb-5 text-xl font-bold text-ink">
            {interpolate(pageContent.catalogue.segmentListing.title, {
              segment: segment.name.toLowerCase(),
            })}
          </h2>
          <IngredientList {...toListing(getCatalog(), segment.id)} label={segment.name} />
        </section>
        <CatalogueNotice className="mt-6" />
        <CatalogueCapabilities />
      </Container>
      <CtaBand {...pageContent.catalogue.sourcingInvite} />
    </>
  );
}

function SegmentHeader({ segment }: { segment: Segment }) {
  return (
    <PageHeader
      title={segment.name}
      description={segment.description}
      breadcrumbs={[
        { label: "Ingredients", href: "/products" },
        { label: segment.name, href: segmentHref(segment) },
      ]}
      eyebrow={<SegmentEyebrow segment={segment} showName={false} />}
    >
      <div className="mt-6 flex flex-wrap gap-2">
        <Badge tone="primary">{segment.productCount} ingredients</Badge>
        <Badge tone="accent">Customisable quantities</Badge>
        <Badge tone="accent">Adaptable packaging</Badge>
      </div>
    </PageHeader>
  );
}
