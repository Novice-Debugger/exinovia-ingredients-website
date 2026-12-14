import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { CategoryCard } from "@/components/catalog/category-card";
import { CtaBand } from "@/components/layout/cta-band";
import { PageHeader, PageHeaderSkeleton } from "@/components/layout/page-header";
import { CatalogueNotice } from "@/components/sections/catalogue-notice";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { getCatalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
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

/** Segment overview: the segment's categories. Only the segment-specific parts read `params`. */
export default function SegmentPage({ params }: PageProps<"/segments/[id]">) {
  return (
    <>
      <Suspense fallback={<PageHeaderSkeleton />}>
        <SegmentHeader params={params} />
      </Suspense>
      <Container className="py-12">
        <Suspense fallback={<CategoryGridSkeleton />}>
          <SegmentCategories params={params} />
        </Suspense>
        <CatalogueNotice className="mt-10" />
      </Container>
      <CtaBand
        title="Discuss your ingredient requirements"
        body="Share the ingredients, grades, quantities and packaging you need, or explore custom sourcing for requirements beyond the catalogue."
        primary={{ label: "Request a Quotation", href: "/quote" }}
        secondary={{ label: "Explore Custom Sourcing", href: "/custom-sourcing" }}
      />
    </>
  );
}

async function SegmentHeader({ params }: { params: Params }) {
  const segment = await resolveSegment(params);
  return (
    <PageHeader
      title={segment.name}
      description={segment.description}
      breadcrumbs={[
        { label: "Ingredients", href: "/products" },
        { label: segment.name, href: `/segments/${segment.id}` },
      ]}
      eyebrow={
        <span className="inline-flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Icon name={segment.icon} className="size-5" />
        </span>
      }
    >
      <div className="mt-6 flex flex-wrap gap-2">
        <Badge tone="primary">{segment.categoryCount} categories</Badge>
        <Badge tone="accent">{segment.productCount} ingredients</Badge>
      </div>
    </PageHeader>
  );
}

async function SegmentCategories({ params }: { params: Params }) {
  const segment = await resolveSegment(params);
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {getCatalog()
        .getCategoriesInSegment(segment.id)
        .map((category) => (
          <CategoryCard key={category.slug} category={category} />
        ))}
    </div>
  );
}

function CategoryGridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-48 rounded-card" />
      ))}
    </div>
  );
}
