import { homeContent } from "@content/pages/home";
import { pageContent } from "@content/pages/pages";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogSearch, SearchInput } from "@/components/catalog/catalog-search";
import { SegmentCard } from "@/components/catalog/segment-card";
import { PageHeader } from "@/components/layout/page-header";
import { CatalogueNotice } from "@/components/sections/catalogue-notice";
import { Container } from "@/components/ui/container";
import { getCatalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { toSearchDocument } from "@/lib/catalog/view-models";
import { fill } from "@/lib/content/tokens";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return pageMetadata({
    title: pageContent.products.title,
    description: fill(pageContent.products.description),
    path: "/products",
  });
}

export default function ProductsPage() {
  const catalog = getCatalog();
  const documents = catalog.products.map((product) => toSearchDocument(catalog, product));
  const placeholder = homeContent.hero.searchPlaceholder;

  return (
    <>
      <PageHeader
        title={pageContent.products.title}
        description={fill(pageContent.products.description)}
        breadcrumbs={[{ label: "Ingredients", href: "/products" }]}
      />
      <Container className="group/catalog py-10 sm:py-12">
        <div className="max-w-2xl">
          <Suspense fallback={<SearchInput placeholder={placeholder} disabled />}>
            <CatalogSearch documents={documents} placeholder={placeholder} />
          </Suspense>
        </div>
        <div className="mt-12 group-has-[[data-searching]]/catalog:hidden">
          <h2 className="sr-only">Portfolio categories</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.segments.map((segment) => (
              <SegmentCard key={segment.id} segment={segment} href={segmentHref(segment)} />
            ))}
          </div>
          <CatalogueNotice className="mt-12" />
        </div>
      </Container>
    </>
  );
}
