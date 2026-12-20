import { company } from "@content/company";
import { articles, type Article } from "@content/blog";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/blog/article-card";
import { ArticleToc, ArticleTocFolded } from "@/components/blog/article-toc";
import {
  articleHref,
  BLOG_PATH,
  categoryLabel,
  formatDate,
  getArticle,
  hubHref,
  relatedArticles,
} from "@/components/blog/articles";
import { plainText, RichText } from "@/components/blog/rich-text";
import { SourceCard } from "@/components/blog/source-card";
import { SourceCta } from "@/components/blog/source-cta";
import { AddToEnquiry } from "@/components/enquiry/add-to-enquiry";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import { siteConfig } from "@/config/site";
import { getCatalog, type Product } from "@/lib/catalog";
import { productHref } from "@/lib/catalog/links";
import { pageMetadata } from "@/lib/seo";

// Every article is built ahead of time and shown in one pass, without placeholders.
export const instant = false;

type Props = PageProps<"/blogs/[slug]">;

async function resolveArticle(params: Props["params"]): Promise<Article> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();
  return article;
}

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await resolveArticle(params);
  const base = pageMetadata({
    title: article.title,
    description: article.excerpt,
    path: articleHref(article),
  });
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      type: "article",
      modifiedTime: article.updated,
      section: categoryLabel(article.category),
      images: [{ url: article.image, alt: article.imageAlt }],
    },
  };
}

const AUTHOR = "Exinovia Editorial Team";

export default async function ArticlePage({ params }: Props) {
  const article = await resolveArticle(params);
  const catalog = getCatalog();
  const source = article.sourceIngredient
    ? catalog.getProduct(article.sourceIngredient)
    : undefined;
  const mentioned = article.mentioned.flatMap((slug) => catalog.getProduct(slug) ?? []);
  const related = relatedArticles(article);
  const entries = article.sections.map(({ id, heading }) => ({ id, heading }));

  return (
    <>
      <ArticleBand article={article} />

      {/* Phones: the article's photo under the band. */}
      <div className="relative mx-4 mt-4 h-[200px] overflow-hidden rounded-[18px] bg-haze md:hidden">
        <Image
          src={article.image}
          alt={article.imageAlt}
          fill
          preload
          sizes="(min-width: 48rem) 1px, 100vw"
          className="object-cover"
        />
      </div>

      <Container
        size="wide"
        className="pt-[18px] md:pt-10 lg:grid lg:grid-cols-[200px_minmax(0,1fr)_300px] lg:items-start lg:gap-10 lg:pt-11 xl:grid-cols-[230px_minmax(0,1fr)_320px] xl:gap-12"
      >
        <ArticleToc entries={entries} className="max-md:hidden lg:sticky lg:top-[108px]" />

        <article className="min-w-0 lg:max-w-[720px]" aria-labelledby="article-title">
          <ArticleTocFolded entries={entries} className="md:hidden" />
          <p className="mt-3 text-base leading-[1.7] text-ink-soft md:mt-8 md:text-[17px] md:leading-[1.75] lg:mt-3.5">
            <RichText text={article.intro} />
          </p>

          {article.quickReference && <QuickReference rows={article.quickReference} />}
          {source && <SourceCard product={source} className="mt-6 md:hidden" />}

          {article.sections.map((section) => (
            <section key={section.id} aria-labelledby={section.id}>
              <h2
                id={section.id}
                className="mt-7 scroll-mt-28 text-[21px] leading-[1.25] font-bold text-primary md:mt-9 md:text-[26px]"
              >
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="mt-3 text-base leading-[1.7] text-ink-soft md:mt-3.5 md:text-[17px] md:leading-[1.75]"
                >
                  <RichText text={paragraph} />
                </p>
              ))}
              {section.bullets && (
                <ul className="mt-3 list-disc space-y-1.5 pl-6 text-base leading-[1.65] text-ink-soft marker:text-accent md:text-[17px]">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>
                      <RichText text={bullet} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <Sources article={article} />
          {mentioned.length > 0 && <Mentioned products={mentioned} />}
          {source && <SourceCard product={source} className="mt-8 max-md:hidden lg:hidden" />}
        </article>

        {source && (
          <SourceCard product={source} className="max-lg:hidden lg:sticky lg:top-[108px]" />
        )}
      </Container>

      {related.length > 0 && <Related related={related} />}
      <SourceCta />
      <JsonLd data={articleJsonLd(article)} />
    </>
  );
}

function ArticleBand({ article }: { article: Article }) {
  const category = categoryLabel(article.category);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: "Blogs & Articles", href: BLOG_PATH },
    { label: category, href: hubHref({ category: article.category }) },
  ];
  return (
    <section
      aria-labelledby="article-title"
      className="on-navy relative rounded-b-[28px] bg-navy-panel px-5 pt-4 pb-6 text-white md:mx-8 md:rounded-b-[40px] md:bg-[linear-gradient(90deg,#204b8a_0%,#1c5f98_50%,#1c80a0_80%,#1f93ad_100%)] md:px-6 md:pt-6 md:pb-8 lg:px-12 lg:pt-[26px] lg:pb-10"
    >
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[inherit]">
        <Topo name="hero-panel-mobile" className="opacity-10 md:hidden" />
      </div>
      <div className="relative mx-auto max-w-[900px]">
        <nav
          aria-label="Breadcrumb"
          className="text-[12.5px] font-medium text-white/80 md:text-[13.5px]"
        >
          <Link href={BLOG_PATH} className="inline-flex items-center gap-1.5 md:hidden">
            <span aria-hidden="true">←</span> Blogs &amp; Articles
          </Link>
          <ol className="flex flex-wrap items-center max-md:hidden">
            {crumbs.map((crumb, index) => (
              <li key={crumb.href}>
                {index > 0 && (
                  <span aria-hidden="true" className="mx-1.5">
                    /
                  </span>
                )}
                <Link href={crumb.href} className="hover:text-white">
                  {crumb.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [...crumbs, { label: article.title, href: articleHref(article) }].map(
              (crumb, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: crumb.label,
                item: `${siteConfig.url}${crumb.href}`,
              }),
            ),
          }}
        />
        <Link
          href={hubHref({ category: article.category })}
          className="mt-3.5 inline-block rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-strong hover:bg-canvas md:mt-[22px] md:px-3 md:py-[5px] md:text-xs"
        >
          {category}
        </Link>
        <h1
          id="article-title"
          className="mt-2.5 font-display text-[27px] leading-[1.2] font-bold tracking-[-0.02em] text-white md:mt-3.5 md:text-[34px] md:leading-[1.15] lg:text-[44px]"
        >
          {article.title}
        </h1>
        <div className="mt-4 flex items-center gap-3 text-sm font-medium text-white/80 md:mt-5">
          <span
            aria-hidden="true"
            className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-canvas font-display text-[13px] font-bold text-primary"
          >
            EX
          </span>
          <p>
            <span className="block font-bold text-white">{AUTHOR}</span>
            Updated <time dateTime={article.updated}>{formatDate(article.updated)}</time> ·{" "}
            {article.readMinutes} min read
          </p>
        </div>
      </div>
    </section>
  );
}

function QuickReference({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <section
      aria-labelledby="quick-reference"
      className="mt-[22px] overflow-hidden rounded-[18px] border border-[#cfeaf1] bg-[#f2fafc]"
    >
      <h2
        id="quick-reference"
        className="border-b border-[#ddebf2] px-[18px] py-3 font-sans text-xs leading-[1.5] font-bold tracking-[0.14em] text-accent-strong uppercase"
      >
        Quick reference · as commonly reported
      </h2>
      <dl>
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid gap-0.5 border-t border-[#ddebf2] px-[18px] py-[11px] text-[15px] font-semibold first:border-t-0 lg:grid-cols-[200px_1fr] lg:gap-4"
          >
            <dt className="text-ink-subtle">{row.label}</dt>
            <dd className="text-primary">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Sources({ article }: { article: Article }) {
  return (
    <section
      aria-labelledby="sources-title"
      className="mt-8 rounded-2xl border border-line bg-[#f7f9fc] p-[18px] md:px-6 md:py-[22px]"
    >
      <h2
        id="sources-title"
        className="font-sans text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase"
      >
        Sources &amp; further reading
      </h2>
      {article.sources.length > 0 && (
        <ol className="mt-2.5 list-decimal pl-[18px] text-sm leading-[1.7] font-medium text-ink-soft md:text-[14.5px]">
          {article.sources.map((source) => (
            <li key={source.url + source.title}>
              <a
                href={source.url}
                rel="noopener"
                className="font-semibold text-primary underline underline-offset-[3px] hover:text-teal-text"
              >
                {source.title}
              </a>{" "}
              <span className="text-ink-subtle">· {source.publisher}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3.5 border-t border-line pt-3 text-[13px] leading-[1.6] text-ink-subtle">
        This article summarises publicly available information for general reference. It is not
        formulation, regulatory or medical advice. Always follow the specification shared with your
        quotation and validate ingredients in your own formulation.
      </p>
    </section>
  );
}

function Mentioned({ products }: { products: Product[] }) {
  return (
    <section aria-labelledby="mentioned-title" className="mt-8 md:mt-11">
      <h2 id="mentioned-title" className="text-[19px] font-bold text-primary md:text-[22px]">
        Ingredients mentioned<span className="max-md:hidden"> in this article</span>
      </h2>
      <ul className="mt-1.5 md:mt-3.5 md:overflow-hidden md:rounded-2xl md:border md:border-line">
        {products.map((product) => (
          <li
            key={product.slug}
            className="flex items-center justify-between gap-3 border-t border-hairline py-3 first:border-t-0 md:grid md:grid-cols-[1.1fr_1.3fr_0.8fr_auto] md:px-4"
          >
            <span className="min-w-0 md:contents">
              <Link
                href={productHref(product)}
                className="block text-[15px] font-semibold text-primary hover:text-teal-text"
              >
                {product.name}
              </Link>
              <span className="block text-[13px] text-ink-muted italic md:text-sm">
                {product.inci}
                {product.inci && product.cas && <span className="md:hidden"> · </span>}
                {product.cas && <span className="md:hidden">CAS {product.cas}</span>}
              </span>
              <span className="text-[13.5px] font-medium text-ink-soft max-md:hidden">
                {product.cas}
              </span>
            </span>
            <span className="flex justify-end">
              <AddToEnquiry slug={product.slug} name={product.name} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Related({ related }: { related: Article[] }) {
  return (
    <Container size="wide" className="pt-10 md:pt-14">
      <section aria-labelledby="related-title">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="related-title" className="text-[19px] font-bold text-primary md:text-[26px]">
            Related articles
          </h2>
          <Link
            href={BLOG_PATH}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-text hover:text-primary max-md:hidden"
          >
            All articles
            <Icon name="arrow-right" strokeWidth={2} className="size-3.5" />
          </Link>
        </div>
        <ul className="mt-3.5 grid gap-3 md:mt-5 md:grid-cols-3 lg:gap-4">
          {related.map((article) => (
            <li key={article.slug} className="flex flex-col *:flex-1">
              <ArticleCard article={article} responsive />
            </li>
          ))}
        </ul>
      </section>
    </Container>
  );
}

function articleJsonLd(article: Article) {
  const url = `${siteConfig.url}${articleHref(article)}`;
  const organization = {
    "@type": "Organization",
    name: company.name,
    url: siteConfig.url,
    logo: { "@type": "ImageObject", url: `${siteConfig.url}/brand/logo-mark.svg` },
  };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    image: [`${siteConfig.url}${article.image}`],
    datePublished: article.updated,
    dateModified: article.updated,
    articleSection: categoryLabel(article.category),
    about: article.topic,
    wordCount: [
      article.intro,
      ...article.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]),
    ]
      .map(plainText)
      .join(" ")
      .split(/\s+/).length,
    inLanguage: "en-GB",
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    author: { ...organization, name: AUTHOR },
    publisher: organization,
  };
}
