import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getCatalog } from "@/lib/catalog";
import { productHref, segmentHref } from "@/lib/catalog/links";

export default function sitemap(): MetadataRoute.Sitemap {
  const catalog = getCatalog();
  const url = (path: string) => `${siteConfig.url}${path}`;
  return [
    { url: url("/"), priority: 1 },
    { url: url("/products"), priority: 0.9 },
    ...catalog.segments.map((segment) => ({ url: url(segmentHref(segment)), priority: 0.85 })),
    ...catalog.products.map((product) => ({ url: url(productHref(product.slug)), priority: 0.6 })),
    ...["/about", "/approach", "/custom-sourcing", "/industries", "/contact", "/faq"].map(
      (path) => ({
        url: url(path),
        priority: 0.5,
      }),
    ),
    { url: url("/privacy"), priority: 0.2 },
    { url: url("/terms"), priority: 0.2 },
  ];
}
