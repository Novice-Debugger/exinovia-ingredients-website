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
  ].filter(Boolean);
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
      <div className="relative">
        <CatalogueBand
          labelledBy="ingredient-title"
          gradient
          className="pb-[58px] md:pt-5 md:pb-8 lg:min-h-[330px] lg:pt-[22px] lg:pb-[84px]"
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
          <div className="mt-3 md:mt-5 md:flex md:items-start md:gap-7 lg:mt-[18px] lg:pr-[352px] xl:pr-[416px]">
            <PouchImage
              name={product.name}
              sizes="170px"
              eager
              className="h-[220px] w-[170px] shrink-0 rounded-[18px] max-md:hidden"
            />
            <div className="min-w-0">
              <Link
                href={segmentHref(segment)}
                className="inline-block rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold tracking-[0.04em] text-accent-strong hover:bg-canvas lg:px-3 lg:text-xs"
              >
                {category}
              </Link>
              <h1
                id="ingredient-title"
                className={cn(
                  "mt-2.5 leading-[1.1] font-bold tracking-[-0.02em] text-white lg:mt-3",
                  product.name.length > 32
                    ? "text-[26px] lg:text-[34px]"
                    : "text-[30px] lg:text-[40px]",
                )}
              >
                {product.name}
              </h1>
              {identifiers.length > 0 && (
                <p className="mt-1 font-accent text-base leading-[1.35] font-light text-cyan-light italic md:mt-1.5 md:text-[19px]">
                  {identifiers.join(" · ")}
                </p>
              )}
              {/* Phones: the photo between the names and the introduction. */}
              <PouchImage
                name={product.name}
                sizes="(min-width: 48rem) 1px, 100vw"
                className="mt-4 aspect-[35/18] w-full rounded-[16px] md:hidden"
              />
              <p className="mt-3.5 max-w-[660px] text-sm leading-[1.55] text-white/85 md:mt-3 md:text-[15px] md:leading-[1.6]">
                {introText(catalog, product)}
              </p>
            </div>
          </div>
          {/* Tablets: the facts and the quotation card inside the band. */}
          <div className="mt-6 space-y-6 max-md:hidden lg:hidden">
            <FactList facts={facts} />
            <QuoteCard product={product} />
          </div>
        </CatalogueBand>
        <FactCard facts={facts} className="md:max-lg:hidden" />
        <p className="mx-6 mt-3 text-[11.5px] font-medium text-ink-subtle max-md:hidden sm:mx-10 lg:hidden">
          * For feasible ingredients.
        </p>
        {/* From `lg` the quotation card stands beside the text, over the band's lower edge. */}
        <QuoteCard
          product={product}
          className="max-lg:hidden lg:absolute lg:top-[57px] lg:right-12 lg:z-10 lg:w-80 xl:right-[calc(max(72px,min(5vw,96px),(100vw-1728px)/2)+8px)] xl:w-[360px]"
        />
      </div>

      <PageSections sections={sections} aside={<MoreThanOne />} />
      <QuoteCard product={product} className="mx-4 mt-6 sm:mx-8 md:hidden" />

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

/** INCI name, CAS number and so on, in a white card over the band's lower edge (phones, desktop). */
function FactCard({ facts, className }: { facts: Fact[]; className?: string }) {
  return (
    <div
      className={cn(
        "relative z-[6] mx-6 -mt-10 sm:mx-10 lg:mr-[400px] lg:ml-12 xl:-mt-[52px] xl:mr-[calc(max(72px,min(5vw,96px),(100vw-1728px)/2)+416px)] xl:ml-[calc(max(72px,min(5vw,96px),(100vw-1728px)/2)+8px)]",
        className,
      )}
    >
      <FactList facts={facts} />
      <p className="mt-1.5 ml-2 text-[11.5px] font-medium text-ink-subtle lg:mt-2 lg:ml-4 lg:text-xs">
        * For feasible ingredients.
      </p>
    </div>
  );
}

/** The facts themselves: two columns on phones, one row on tablets and wide screens. */
function FactList({ facts }: { facts: Fact[] }) {
  // A long INCI name gets more room when there is room to give.
  const columns =
    facts.length < 6 && (facts[0]?.value?.length ?? 0) > 18
      ? `1.4fr repeat(${facts.length - 1}, minmax(0, 1fr))`
      : `repeat(${facts.length}, minmax(0, 1fr))`;
  return (
    <div className="rounded-2xl border border-line bg-canvas p-1 text-ink shadow-float md:px-1.5 md:py-2.5">
      <div className="overflow-hidden">
        {/* The outer lines of the cells are pulled out of sight, leaving only those between. */}
        <dl
          style={{ "--facts": columns } as CSSProperties}
          className={cn(
            "-mt-px -ml-px grid grid-cols-2",
            // One row as soon as "Minimum order" fits on a line.
            facts.length < 6
              ? "md:grid-cols-(--facts) lg:grid-cols-3 xl:grid-cols-(--facts)"
              : "md:grid-cols-3 min-[87.5rem]:grid-cols-(--facts)",
          )}
        >
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="min-w-0 border-t border-l border-hairline px-3 py-2.5 md:border-line md:py-1.5 min-[87.5rem]:px-4"
            >
              <dt className="text-[10px] font-bold tracking-[0.1em] text-ink-subtle uppercase md:text-[10.5px]">
                {fact.label}
              </dt>
              <dd className="mt-0.5 text-sm leading-[1.35] font-semibold break-words text-primary md:text-[14.5px]">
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
        "rounded-[20px] border border-line bg-canvas p-[18px] text-ink shadow-float lg:p-[22px]",
        className,
      )}
    >
      <h2 className="text-lg leading-tight font-bold text-primary">{copy.quote.title}</h2>
      <p className="mt-1 text-[13.5px] leading-[1.45] text-ink-subtle">{copy.quote.body}</p>
      <QuoteActions slug={product.slug} name={product.name} />
      <p className="mt-3 flex items-center gap-2.5 border-t border-hairline pt-3 text-[13.5px] leading-[1.35] font-medium text-ink-muted">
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
    <div className="relative overflow-hidden rounded-[22px] bg-surface p-6">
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
      <section aria-labelledby="formulated-with">
        <h2
          id="formulated-with"
          className="text-lg font-bold tracking-[-0.01em] text-primary md:text-[26px] md:leading-[1.2]"
        >
          Commonly formulated with<span className="max-md:sr-only"> {product.name}</span>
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
          <p className="mt-3.5 text-sm leading-[1.6] text-ink-muted">
            {related.length > 0 ? `Also used with: ${others}.` : `Often used with: ${others}.`}
          </p>
        )}
      </section>
    </Container>
  );
}
