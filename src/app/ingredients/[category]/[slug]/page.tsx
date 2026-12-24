import { pageContent } from "@content/pages/pages";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import { CatalogueBand } from "@/components/catalog/catalogue-band";
import { IngredientTable } from "@/components/catalog/ingredient-table";
import { PageSections } from "@/components/catalog/page-sections";
import { PouchImage } from "@/components/catalog/pouch-image";
import { EnquiryBar } from "@/components/enquiry/enquiry-bar";
import { QuoteActions } from "@/components/enquiry/quote-card";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import { siteConfig } from "@/config/site";
import { getCatalog, type Product } from "@/lib/catalog";
import { capitalize, introText, metaDescription, overviewParagraphs } from "@/lib/catalog/copy";
import { CATALOGUE_PATH, productHref, segmentHref } from "@/lib/catalog/links";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

const copy = pageContent.ingredient;

// Every ingredient page is built ahead of time and shown in one pass, without placeholders.
export const instant = false;

type Props = PageProps<"/ingredients/[category]/[slug]">;

async function resolveProduct(params: Props["params"]): Promise<Product> {
  const { category, slug } = await params;
  const product = getCatalog().getProduct(slug);
  if (!product || product.category !== category) notFound();
  return product;
}

export function generateStaticParams() {
  return getCatalog().products.map(({ category, slug }) => ({ category, slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await resolveProduct(params);
  const cas = product.cas ? ` (CAS ${product.cas})` : "";
  return pageMetadata({
    absoluteTitle: `${product.name}${cas} Supplier in India | From 1 kg | Exinovia`,
    description: metaDescription(product),
    path: productHref(product),
  });
}

export default async function IngredientPage({ params }: Props) {
  const product = await resolveProduct(params);
  const catalog = getCatalog();
  const segment = catalog.getSegmentOf(product);
  const category = segment.listLabel ?? segment.label;
  const identifiers = [
    product.inci && `INCI: ${product.inci}`,
    product.cas && `CAS ${product.cas}`,
  ].filter((identifier): identifier is string => Boolean(identifier));
  const facts = [
    { label: "INCI name", value: product.inci },
    { label: "CAS number", value: product.cas },
    { label: "Also known as", value: product.aka?.join(", ") },
    { label: "Category", value: category },
    { label: "Form", value: product.form },
    { label: "Minimum order", value: "From 1 kg*" },
  ].filter((fact) => fact.value);
  const related = product.formulatedWith.flatMap((slug) => catalog.getProduct(slug) ?? []);

  // FAQs and articles join these sections once their content exists.
  const sections = [
    {
      id: "overview",
      tab: "Overview",
      title: "Overview",
      content: (
        <div className="space-y-3 text-[14.5px] leading-[1.65] text-ink-muted lg:text-base lg:leading-[1.7]">
          {overviewParagraphs(catalog, product).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      ),
    },
    {
      id: "applications",
      tab: "Applications",
      title: "Applications",
      content: product.industries.length > 0 && <Applications product={product} />,
    },
    {
      id: "specifications",
      tab: "Specifications",
      title: "Typical specifications",
      content: product.specifications.length > 0 && <Specifications product={product} />,
    },
  ].filter((section) => section.content);

  return (
    <>
      <CatalogueBand
        labelledBy="ingredient-title"
        gradient
        shape="ingredient"
        className="z-[6] pb-6 md:pb-11"
      >
        <Breadcrumbs
          tone="dark"
          compact
          items={[
            { label: "Product Catalogue", href: CATALOGUE_PATH },
            { label: category, href: segmentHref(segment) },
            { label: product.name, href: productHref(product) },
          ]}
        />
        <div className="mt-3.5 md:mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-14">
          <div>
            <div className="flex items-start gap-3.5 md:gap-7">
              <PouchImage
                name={product.name}
                sizes="(min-width: 48rem) 170px, 104px"
                eager
                className="h-[140px] w-[104px] shrink-0 rounded-[14px] md:h-[229px] md:w-[170px] md:rounded-[22px]"
              />
              <div className="min-w-0 flex-1">
                <Link
                  href={segmentHref(segment)}
                  className="inline-block rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold tracking-[0.04em] text-accent-strong hover:bg-canvas md:px-3 md:py-[5px] md:text-xs"
                >
                  {category}
                </Link>
                <h1
                  id="ingredient-title"
                  className={cn(
                    "mt-2 leading-[1.12] font-bold tracking-[-0.02em] text-white md:mt-3.5 md:leading-[1.1] xl:leading-[1.08]",
                    product.name.length > 32
                      ? "text-[23px] md:text-[30px] lg:text-[32px] xl:text-[40px]"
                      : "text-[27px] md:text-[38px] lg:text-[40px] xl:text-[52px]",
                  )}
                >
                  {/* A dash ends the line rather than starting the next. */}
                  {product.name.replaceAll(" – ", "\u00a0– ")}
                </h1>
                {identifiers.length > 0 && (
                  <p className="mt-1.5 font-accent text-[15px] leading-[1.35] font-light text-cyan-light italic md:mt-2 md:text-[22px]">
                    {/* A CAS number is not split over two lines. */}
                    {identifiers.map((identifier, index) => (
                      <span key={identifier}>
                        {index > 0 && " · "}
                        <span
                          className={identifier.startsWith("CAS") ? "whitespace-nowrap" : undefined}
                        >
                          {identifier}
                        </span>
                      </span>
                    ))}
                  </p>
                )}
                <p className="mt-[18px] max-w-[600px] text-[16.5px] leading-[1.65] text-white/80 max-md:hidden">
                  {introText(catalog, product)}
                </p>
              </div>
            </div>
            {/* Phones: the introduction runs under the photo and the names. */}
            <p className="mt-3 text-[14.5px] leading-[1.6] text-white/[0.88] md:hidden">
              {introText(catalog, product)}
            </p>
            {/* Over the band's lower edge on phones and wide screens; inside it on tablets. */}
            <FactList
              facts={facts}
              className="relative z-[2] mt-5 -mb-16 max-md:-mx-3 md:mt-[30px] md:mb-0 lg:mt-[34px] lg:-mb-[78px]"
            />
          </div>
          {/* Tablets: under the facts; wide screens: beside the text, over the band's lower edge. */}
          <QuoteCard
            product={product}
            className="relative z-[3] max-md:hidden md:mt-7 lg:mt-0 lg:-mb-[150px]"
          />
        </div>
      </CatalogueBand>
      <p className="mt-[72px] ml-8 text-xs font-medium text-[#4b5565] md:mt-[52px] md:text-[12.5px] lg:ml-16 xl:ml-[calc(max(72px,min(5vw,96px),(100vw-1728px)/2)+24px)]">
        * For feasible ingredients.
      </p>

      <PageSections sections={sections} aside={<MoreThanOne />} />
      <QuoteCard product={product} className="mx-4 mt-6 motion-rise md:hidden" />

      {(related.length > 0 || product.alsoUsedWith.length > 0) && (
        <FormulatedWith product={product} related={related} />
      )}

      <EnquiryBar />
      <JsonLd data={productJsonLd(product)} />
    </>
  );
}

interface Fact {
  label: string;
  value?: string;
}

/** INCI name, CAS number and so on: two columns on phones, one row on tablets and wide screens. */
function FactList({ facts, className }: { facts: Fact[]; className?: string }) {
  return (
    <div
      style={{ "--facts": `repeat(${facts.length}, minmax(0, 1fr))` } as CSSProperties}
      className={cn(
        "overflow-hidden rounded-[18px] border border-line bg-canvas py-1 text-ink shadow-[0_24px_44px_-28px_rgb(23_64_111/0.55)] md:px-0.5 md:py-[18px] lg:px-1.5 lg:max-xl:py-2",
        className,
      )}
    >
      <div className="overflow-hidden">
        {/* The outer lines of the cells are pulled out of sight, leaving only those between. */}
        <dl className="-mt-px -ml-px grid grid-cols-2 md:grid-cols-(--facts) lg:grid-cols-3 xl:grid-cols-(--facts)">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="min-w-0 border-t border-l border-line px-4 py-3 md:py-0.5 lg:max-xl:py-2"
            >
              <dt className="text-[10.5px] font-bold tracking-[0.12em] text-[#4b5565] uppercase">
                {fact.label}
              </dt>
              <dd className="mt-[3px] text-[15px] leading-[1.35] font-semibold break-words text-primary md:mt-[5px]">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function QuoteCard({ product, className }: { product: Product; className?: string }) {
  return (
    <aside
      aria-label={`Enquire about ${product.name}`}
      className={cn(
        "rounded-[22px] border border-line bg-canvas p-5 text-ink shadow-[0_30px_60px_-36px_rgb(12_30_60/0.45)] md:p-[26px]",
        className,
      )}
    >
      <h2 className="font-display text-xl leading-tight font-bold text-primary">
        {copy.quote.title}
      </h2>
      <p className="mt-1 text-sm leading-[1.45] text-ink-subtle">{copy.quote.body}</p>
      <QuoteActions slug={product.slug} name={product.name} />
      <p className="mt-4 flex items-center gap-2.5 border-t border-hairline pt-3.5 text-[13.5px] leading-[1.35] font-medium text-ink-muted">
        <Icon name="specification" className="size-[18px] shrink-0 text-teal" />
        {copy.quote.note}
      </p>
    </aside>
  );
}

function productJsonLd(product: Product) {
  const catalog = getCatalog();
  const otherNames = [product.inci, ...(product.aka ?? [])].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    url: `${siteConfig.url}${productHref(product)}`,
    description: introText(catalog, product),
    category: catalog.getSegmentOf(product).name,
    ...(otherNames.length ? { alternateName: otherNames } : {}),
    ...(product.cas
      ? {
          identifier: {
            "@type": "PropertyValue",
            propertyID: "CAS",
            name: "CAS number",
            value: product.cas,
          },
        }
      : {}),
  };
}

function Applications({ product }: { product: Product }) {
  const industries = getCatalog().industries.filter((i) => product.industries.includes(i.id));
  return (
    <>
      <ul className="grid max-md:divide-y max-md:divide-hairline md:grid-cols-2 md:gap-3">
        {industries.map((industry) => (
          <li
            key={industry.id}
            className="flex items-center gap-3 py-3 first:pt-0 md:gap-3.5 md:rounded-2xl md:border md:border-line md:p-[18px] md:first:pt-[18px]"
          >
            <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[11px] bg-ice md:size-[42px] md:rounded-xl">
              <Icon name={industry.icon} className="size-[21px] text-primary" />
            </span>
            <span className="font-display text-[15.5px] font-bold text-primary">
              {industry.name}
            </span>
          </li>
        ))}
      </ul>
      {product.uses.length > 0 && (
        <>
          <h3 className="mt-5 font-sans text-[11.5px] font-bold tracking-[0.12em] text-ink-subtle uppercase">
            Used in products such as
          </h3>
          <ul className="mt-2.5 flex flex-wrap gap-2">
            {product.uses.map((use) => (
              <li
                key={use}
                className="rounded-full bg-frost px-3 py-1.5 text-[13px] font-semibold text-chip-ink"
              >
                {capitalize(use)}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Specifications({ product }: { product: Product }) {
  return (
    <>
      <dl className="md:overflow-hidden md:rounded-2xl md:border md:border-line">
        {product.specifications.map((row) => (
          <div
            key={row.label}
            className="flex justify-between gap-3 border-t border-hairline py-2.5 text-sm first:border-t-0 md:grid md:grid-cols-[1fr_1.4fr] md:gap-4 md:px-[18px] md:py-3 md:text-[14.5px]"
          >
            <dt className="font-medium text-ink-subtle">{row.label}</dt>
            <dd className="font-semibold text-ink-soft max-md:text-right">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 text-[13px] font-medium text-ink-subtle">{copy.specificationNote}</p>
    </>
  );
}

function MoreThanOne() {
  return (
    <div className="relative overflow-hidden rounded-[18px] bg-surface p-5 md:rounded-[22px] md:p-6">
      <Topo name="faq-card" className="opacity-70" />
      <div className="relative">
        <h2 className="text-[17px] font-bold text-primary">{copy.more.title}</h2>
        <p className="mt-1.5 text-[14.5px] leading-[1.55] text-ink-muted">{copy.more.body}</p>
        <Link
          href={CATALOGUE_PATH}
          className="mt-3.5 inline-flex items-center gap-2 text-[14.5px] font-semibold text-primary hover:text-teal-text"
        >
          {copy.more.action}
          <Icon name="arrow-right" strokeWidth={2} className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}

function FormulatedWith({ product, related }: { product: Product; related: Product[] }) {
  const others = product.alsoUsedWith.join(", ");
  return (
    <Container size="wide" className="pt-9 md:pt-14">
      <section aria-labelledby="formulated-with" className="motion-rise">
        <h2
          id="formulated-with"
          className="text-lg font-bold tracking-[-0.01em] text-primary md:text-[26px] md:leading-[1.2]"
        >
          Commonly formulated with {product.name}
        </h2>
        {related.length > 0 && (
          <>
            <p className="mt-2 mb-3 text-sm text-ink-muted md:mb-4 md:text-[15px]">
              {copy.relatedIntro}
            </p>
            <IngredientTable
              label={`Commonly formulated with ${product.name}`}
              rows={related.map(({ slug, name, inci, cas, category }) => ({
                slug,
                name,
                inci,
                cas,
                category,
              }))}
            />
          </>
        )}
        {others && (
          <p className="mt-3.5 text-[13.5px] leading-[1.6] font-medium text-ink-soft">
            {related.length > 0 ? `Also used with: ${others}.` : `Often used with: ${others}.`}
          </p>
        )}
      </section>
    </Container>
  );
}
