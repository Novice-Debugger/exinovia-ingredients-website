import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryNav } from "@/components/catalog/category-nav";
import { CategoryProductList } from "@/components/catalog/category-product-list";
import { CtaBand } from "@/components/layout/cta-band";
import { PageHeader, PageHeaderSkeleton } from "@/components/layout/page-header";
import { CatalogueNotice } from "@/components/sections/catalogue-notice";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { getCatalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { resolveCategory } from "@/lib/catalog/route-params";
import { toListing } from "@/lib/catalog/view-models";
import { pageMetadata } from "@/lib/seo";

type Params = PageProps<"/categories/[slug]">["params"];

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
 * The page itself never awaits `params`: layout, sidebar and CTA are part of the instant App Shell,
 * and only the category-specific sections stream in behind skeletons on client navigation.
 * (Every category is prerendered, so a full page load still gets complete HTML.)
 */
export default function CategoryPage({ params }: PageProps<"/categories/[slug]">) {
  return (
    <>
      <Suspense fallback={<PageHeaderSkeleton />}>
        <CategoryHeader params={params} />
      </Suspense>

      <Container className="grid gap-10 py-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:py-12">
        <aside className="hidden lg:block">
          <Suspense fallback={<CategoryNav />}>
            <ActiveCategoryNav params={params} />
          </Suspense>
        </aside>
        <div>
          <Suspense fallback={<ProductListSkeleton />}>
            <CategoryProducts params={params} />
          </Suspense>
          <CatalogueNotice className="mt-6" />
        </div>
      </Container>

      <CtaBand
        title="Requirement not listed?"
        body="Explore ingredient possibilities beyond the catalogue. Share the ingredient, specification and quantity, and we will evaluate suitable sourcing options."
        primary={{ label: "Explore Custom Sourcing", href: "/custom-sourcing" }}
        secondary={{ label: "Request a Quotation", href: "/quote" }}
      />
    </>
  );
}

async function CategoryHeader({ params }: { params: Params }) {
  const category = await resolveCategory(params);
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
      eyebrow={
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Icon name={category.icon} className="size-4" />
          </span>
          {segment?.name}
        </span>
      }
    >
      <div className="mt-6 flex flex-wrap gap-2">
        <Badge tone="primary">{category.productCount} ingredients</Badge>
        <Badge tone="accent">Customisable quantities</Badge>
        <Badge tone="accent">Adaptable packaging</Badge>
      </div>
    </PageHeader>
  );
}

async function ActiveCategoryNav({ params }: { params: Params }) {
  const category = await resolveCategory(params);
  return <CategoryNav activeSlug={category.slug} />;
}

async function CategoryProducts({ params }: { params: Params }) {
  const category = await resolveCategory(params);
  const { columns, rows } = toListing(getCatalog(), category.slug);
  return <CategoryProductList rows={rows} columns={columns} categoryName={category.name} />;
}

function ProductListSkeleton() {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Skeleton className="h-11 w-full max-w-sm rounded-lg" />
        <Skeleton className="hidden h-4 w-24 sm:block" />
      </div>
      <div className="divide-y divide-line overflow-hidden rounded-card border border-line">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-4 py-4">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-9 w-20 rounded-full" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading products…</span>
    </div>
  );
}
