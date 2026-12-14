import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getCatalog } from "@/lib/catalog";
import { categoryHref, productHref, segmentHref } from "@/lib/catalog/links";

export default function sitemap(): MetadataRoute.Sitemap {
  const catalog = getCatalog();
  const url = (path: string) => `${siteConfig.url}${path}`;
  const segmentPages = catalog.segments
    .map((segment) => segmentHref(catalog, segment))
    .filter((href) => href.startsWith("/segments/"));
  return [
    { url: url("/"), priority: 1 },
    { url: url("/products"), priority: 0.9 },
    ...segmentPages.map((href) => ({ url: url(href), priority: 0.85 })),
    ...catalog.categories.map((category) => ({
      url: url(categoryHref(category.slug)),
      priority: 0.8,
    })),
    ...catalog.products.map((product) => ({ url: url(productHref(product.slug)), priority: 0.6 })),
    ...["/about", "/approach", "/custom-sourcing", "/industries", "/contact", "/faq"].map(
      (path) => ({
        url: url(path),
        priority: 0.5,
      }),
    ),
    { url: url("/privacy"), priority: 0.2 },
  ];
}
