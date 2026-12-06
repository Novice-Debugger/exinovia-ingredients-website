import { homeContent } from "@content/pages/home";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogSearch, SearchInput } from "@/components/catalog/catalog-search";
import { CategoryDirectory } from "@/components/catalog/category-directory";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { getCatalog } from "@/lib/catalog";
import { toSearchDocument } from "@/lib/catalog/view-models";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  const catalog = getCatalog();
  return pageMetadata({
    title: "All products",
    description: `Browse ${catalog.products.length} cosmetic raw materials across ${catalog.categories.length} categories and request a quote for any quantity.`,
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
        title="Product catalogue"
        description={`Search ${catalog.products.length} ingredients or browse by category. Add what you need to your quote list.`}
        breadcrumbs={[{ label: "Products", href: "/products" }]}
      />
      <Container className="group/catalog py-10 sm:py-12">
        <div className="max-w-2xl">
          <Suspense fallback={<SearchInput placeholder={placeholder} disabled />}>
            <CatalogSearch documents={documents} placeholder={placeholder} />
          </Suspense>
        </div>
        <div className="mt-12 group-has-[[data-searching]]/catalog:hidden">
          <CategoryDirectory catalog={catalog} />
        </div>
      </Container>
    </>
  );
}
