import { pageContent } from "@content/pages/pages";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CategoryCard } from "@/components/catalog/category-card";
import { CategoryProductList } from "@/components/catalog/category-product-list";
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
import { toSegmentListing } from "@/lib/catalog/view-models";
import { interpolate } from "@/lib/content/interpolate";
import { pageMetadata } from "@/lib/seo";

type Params = PageProps<"/segments/[id]">["params"];

async function resolveSegment(params: Params) {
  const { id } = await params;
  const catalog = getCatalog();
  const segment = catalog.getSegment(id);
  if (!segment) notFound();
  // Single-category segments have no overview of their own; their canonical page is the category.
  const href = segmentHref(catalog, segment);
  if (href !== `/segments/${segment.id}`) permanentRedirect(href);
  return segment;
}

export function generateStaticParams() {
  const catalog = getCatalog();
  return catalog.segments
    .filter((segment) => segmentHref(catalog, segment) === `/segments/${segment.id}`)
    .map((segment) => ({ id: segment.id }));
}

export async function generateMetadata({ params }: PageProps<"/segments/[id]">): Promise<Metadata> {
  const segment = await resolveSegment(params);
  return pageMetadata({
    title: segment.name,
    description: `${segment.summary} ${segment.description} Explore ${segment.productCount} ingredients from Exinovia Ingredients.`,
    path: `/segments/${segment.id}`,
  });
}

/**
 * Segment landing page (Blueprint WS06 category content): introduction, categories, a searchable
 * listing of every ingredient in the segment, capabilities and the sourcing invitation.
 * Every segment is prerendered, so the page renders in one pass with no Suspense fallbacks: a
 * header skeleton revealed after first paint made the page jump on phones (CLS).
 */
export const instant = false;

export default async function SegmentPage({ params }: PageProps<"/segments/[id]">) {
  const segment = await resolveSegment(params);
  const catalog = getCatalog();
  return (
    <>
      <SegmentHeader segment={segment} />
      <Container className="py-12">
        <section aria-labelledby="segment-categories">
          <h2 id="segment-categories" className="mb-5 text-xl font-bold text-ink">
            {pageContent.catalogue.segmentCategories.title}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.getCategoriesInSegment(segment.id).map((category) => (
              <CategoryCard key={category.slug} category={category} />
            ))}
          </div>
        </section>
        <section aria-labelledby="segment-ingredients" className="mt-16">
          <h2 id="segment-ingredients" className="mb-5 text-xl font-bold text-ink">
            {interpolate(pageContent.catalogue.segmentListing.title, {
              segment: segment.name.toLowerCase(),
            })}
          </h2>
          <CategoryProductList {...toSegmentListing(catalog, segment.id)} label={segment.name} />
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
        { label: segment.name, href: `/segments/${segment.id}` },
      ]}
      eyebrow={<SegmentEyebrow segment={segment} />}
    >
      <div className="mt-6 flex flex-wrap gap-2">
        <Badge tone="primary">{segment.categoryCount} categories</Badge>
        <Badge tone="accent">{segment.productCount} ingredients</Badge>
      </div>
    </PageHeader>
  );
}
