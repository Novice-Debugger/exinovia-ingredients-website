import { pageContent } from "@content/pages/pages";
import type { Metadata } from "next";
import { CategoryNav } from "@/components/catalog/category-nav";
import { CategoryProductList } from "@/components/catalog/category-product-list";
import { SegmentEyebrow } from "@/components/catalog/segment-eyebrow";
import { CtaBand } from "@/components/layout/cta-band";
import { PageHeader } from "@/components/layout/page-header";
import { CatalogueCapabilities } from "@/components/sections/catalogue-capabilities";
import { CatalogueNotice } from "@/components/sections/catalogue-notice";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { getCatalog } from "@/lib/catalog";
import type { Category } from "@/lib/catalog/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { resolveCategory } from "@/lib/catalog/route-params";
import { toListing } from "@/lib/catalog/view-models";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return getCatalog().categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const category = await resolveCategory(params);
  return pageMetadata({
    title: category.name,
    description: `${category.summary} ${category.productCount} ingredients available for requirement-driven supply in customisable quantities and adaptable packaging. Request a quotation from Exinovia Ingredients.`,
    path: `/categories/${category.slug}`,
  });
}

/**
 * Every category is prerendered (generateStaticParams), so the page renders in one pass with no
 * Suspense fallbacks. React reveals streamed boundaries about 300 ms after first paint, so a header
 * skeleton here made the page jump on phones (CLS ≈ 0.12, over the Blueprint's 0.1 target).
 * Client navigations stay fast because each category page is prefetched whole.
 */
export const instant = false;

export default async function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  const category = await resolveCategory(params);
  return (
    <>
      <CategoryHeader category={category} />

      <Container className="grid gap-10 py-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:py-12">
        <aside className="hidden lg:block">
          <CategoryNav activeSlug={category.slug} />
        </aside>
        <div>
          <CategoryProductList {...toListing(getCatalog(), category.slug)} label={category.name} />
          <CatalogueNotice className="mt-6" />
          <CatalogueCapabilities />
        </div>
      </Container>

      <CtaBand {...pageContent.catalogue.sourcingInvite} />
    </>
  );
}

function CategoryHeader({ category }: { category: Category }) {
  const catalog = getCatalog();
  const segment = catalog.getSegment(category.segment);
  return (
    <PageHeader
      title={category.name}
      description={category.description}
      breadcrumbs={[
        { label: "Ingredients", href: "/products" },
        ...(segment && segmentHref(catalog, segment) !== `/categories/${category.slug}`
          ? [{ label: segment.name, href: segmentHref(catalog, segment) }]
          : []),
        { label: category.name, href: `/categories/${category.slug}` },
      ]}
      eyebrow={segment ? <SegmentEyebrow segment={segment} /> : undefined}
    >
      <div className="mt-6 flex flex-wrap gap-2">
        <Badge tone="primary">{category.productCount} ingredients</Badge>
        <Badge tone="accent">Customisable quantities</Badge>
        <Badge tone="accent">Adaptable packaging</Badge>
      </div>
    </PageHeader>
  );
}
