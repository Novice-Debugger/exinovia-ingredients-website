import { company } from "@content/company";
import { Check, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductEnquiryPanel } from "@/components/enquiry/product-enquiry-panel";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { pageContent } from "@content/pages/pages";
import { getCatalog } from "@/lib/catalog";
import { resolveProduct } from "@/lib/catalog/route-params";
import { toProductSummary } from "@/lib/catalog/view-models";
import { getContentTokens } from "@/lib/content/tokens";
import { interpolate } from "@/lib/content/interpolate";
import { CatalogueNotice } from "@/components/sections/catalogue-notice";
import { pageMetadata } from "@/lib/seo";
import { cn, telLink, whatsappLink } from "@/lib/utils";

type Params = PageProps<"/products/[slug]">["params"];

export function generateStaticParams() {
  return getCatalog().products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await resolveProduct(params);
  const catalog = getCatalog();
  const category = catalog.getCategory(product.category);
  const segment = category ? catalog.getSegment(category.segment) : undefined;
  const aka = product.aka?.length ? ` Also known as ${product.aka.slice(0, 3).join(", ")}.` : "";
  return pageMetadata({
    title: product.name,
    description: `${product.name}${segment ? `, ${segment.name.toLowerCase()}` : ""} from ${company.name}, Vadodara. Request a quotation for customisable quantities and adaptable packaging.${aka}`,
    path: `/products/${product.slug}`,
  });
}

/**
 * The page never awaits `params` itself: the layout, quote panel frame and selling points are part
 * of the instant App Shell, and only product-specific sections stream in behind skeletons on client
 * navigation. (Every product is prerendered, so a full page load still gets complete HTML.)
 */
export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <>
      <Container className="pt-8">
        <Suspense fallback={<Skeleton className="h-5 w-72" />}>
          <ProductBreadcrumbs params={params} />
        </Suspense>
      </Container>

      <Container className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:py-10">
        <div>
          <Suspense fallback={<ProductSummarySkeleton />}>
            <ProductSummary params={params} />
          </Suspense>
          <ul className="mt-10 grid gap-3 sm:grid-cols-3">
            {pageContent.product.assurances.map((point) => (
              <li
                key={point}
                className="flex items-center gap-2 rounded-xl bg-surface px-4 py-3 text-sm font-medium text-ink"
              >
                <Check className="size-4 shrink-0 text-success" aria-hidden="true" /> {point}
              </li>
            ))}
          </ul>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-card border border-line bg-canvas p-5 shadow-card sm:p-6">
            <h2 id="enquire" className="scroll-mt-28 text-lg font-bold text-ink">
              Enquire About This Ingredient
            </h2>
            <p className="mt-1 mb-5 text-sm text-ink-muted">
              Request a quotation, discuss sample requirements or request product documentation.
            </p>
            <Suspense fallback={<EnquirySkeleton />}>
              <ProductEnquiry params={params} />
            </Suspense>
          </div>
          <Suspense fallback={<TalkToUs />}>
            <ProductTalkToUs params={params} />
          </Suspense>
        </aside>
      </Container>

      <Suspense fallback={<RelatedProductsSkeleton />}>
        <RelatedProducts params={params} />
      </Suspense>
    </>
  );
}

async function ProductBreadcrumbs({ params }: { params: Params }) {
  const product = await resolveProduct(params);
  const category = getCatalog().getCategory(product.category);
  return (
    <Breadcrumbs
      items={[
        { label: "Ingredients", href: "/products" },
        ...(category ? [{ label: category.name, href: `/categories/${category.slug}` }] : []),
        { label: product.name, href: `/products/${product.slug}` },
      ]}
    />
  );
}

async function ProductSummary({ params }: { params: Params }) {
  const product = await resolveProduct(params);
  const catalog = getCatalog();
  const category = catalog.getCategory(product.category);
  const segment = category ? catalog.getSegment(category.segment) : undefined;
  // Internal attributes (e.g. unverified traditional-use claims) are never displayed.
  const attributes = catalog.getPublicAttributes(product);
  const intro =
    product.description ??
    interpolate(pageContent.product.introTemplate, {
      ...getContentTokens(),
      name: product.name,
      segment: segment?.name.toLowerCase() ?? "ingredient",
      category: category?.name ?? "the catalogue",
    });

  return (
    <>
      <div className="flex items-start gap-5">
        <span className="hidden size-20 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-md sm:inline-flex">
          <Icon name={category?.icon ?? "flask-conical"} className="size-9" />
        </span>
        <div className="min-w-0">
          {category && (
            <Link
              href={`/categories/${category.slug}`}
              className="text-sm font-semibold text-accent-strong hover:underline"
            >
              {category.name}
            </Link>
          )}
          <h1 className="mt-1 text-3xl font-bold text-ink sm:text-4xl">{product.name}</h1>
          {product.aka && product.aka.length > 0 && (
            <p className="mt-2 text-sm text-ink-muted">
              Also known as: <span className="text-ink">{product.aka.join(" · ")}</span>
            </p>
          )}
        </div>
      </div>

      <p className="mt-8 max-w-2xl leading-relaxed text-ink-muted">{intro}</p>

      {(attributes.length > 0 || product.options) && (
        <section aria-labelledby="specs-heading" className="mt-10">
          <h2 id="specs-heading" className="text-lg font-bold text-ink">
            Ingredient details
          </h2>
          <dl className="mt-4 divide-y divide-line overflow-hidden rounded-card border border-line">
            {product.options && (
              <div className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
                <dt className="text-sm text-ink-muted">{product.options.label} options</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {product.options.values.map((value) => (
                    <span
                      key={value}
                      className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary"
                    >
                      {value}
                    </span>
                  ))}
                </dd>
              </div>
            )}
            {attributes.map((attribute) => (
              <div
                key={attribute.key}
                className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4"
              >
                <dt className="text-sm text-ink-muted">{attribute.label}</dt>
                <dd className={cn("text-sm text-ink", attribute.italic && "italic")}>
                  {attribute.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <CatalogueNotice className="mt-6" />
    </>
  );
}

async function ProductEnquiry({ params }: { params: Params }) {
  const product = await resolveProduct(params);
  return <ProductEnquiryPanel product={toProductSummary(getCatalog(), product)} />;
}

async function ProductTalkToUs({ params }: { params: Params }) {
  const product = await resolveProduct(params);
  return <TalkToUs productName={product.name} />;
}

/** Call / WhatsApp links. Without a product name (loading state) the WhatsApp message is generic. */
function TalkToUs({ productName }: { productName?: string }) {
  const whatsapp = company.contact.whatsapp;
  const message = `Hello ${company.name}, I would like to discuss a requirement${productName ? ` for ${productName}` : ""}.`;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-ink-muted">
      <span>Prefer to talk?</span>
      <a
        href={telLink(company.contact.phone)}
        className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
      >
        <Phone className="size-4" aria-hidden="true" /> Call
      </a>
      {whatsapp && (
        <a
          href={whatsappLink(whatsapp, message)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-whatsapp hover:underline"
        >
          <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp
        </a>
      )}
    </div>
  );
}

async function RelatedProducts({ params }: { params: Params }) {
  const product = await resolveProduct(params);
  const catalog = getCatalog();
  const category = catalog.getCategory(product.category);
  const related = catalog.getRelatedProducts(product, 8);
  if (!category || related.length === 0) return null;

  return (
    <Container className="mt-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-xl font-bold text-ink">More in {category.name}</h2>
        <Link
          href={`/categories/${category.slug}`}
          className="text-sm font-semibold text-primary hover:underline"
        >
          Explore all {category.productCount}
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((item) => (
          <ProductCard
            key={item.slug}
            product={toProductSummary(catalog, item)}
            subtitle={item.aka?.[0]}
          />
        ))}
      </div>
    </Container>
  );
}

function ProductSummarySkeleton() {
  return (
    <div>
      <div className="flex items-start gap-5">
        <Skeleton className="hidden size-20 shrink-0 rounded-2xl sm:block" />
        <div className="flex-1 space-y-3 pt-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-full max-w-sm" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <Skeleton className="mt-8 h-4 w-full max-w-2xl" />
      <Skeleton className="mt-2 h-4 w-full max-w-xl" />
      <Skeleton className="mt-10 h-28 w-full rounded-card" />
      <span className="sr-only">Loading product…</span>
    </div>
  );
}

function EnquirySkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-11 w-full rounded-lg" />
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-11 w-full rounded-lg" />
      <Skeleton className="h-12 w-full rounded-control" />
    </div>
  );
}

function RelatedProductsSkeleton() {
  return (
    <Container className="mt-10">
      <Skeleton className="mb-5 h-6 w-56" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[4.5rem] rounded-card" />
        ))}
      </div>
    </Container>
  );
}
