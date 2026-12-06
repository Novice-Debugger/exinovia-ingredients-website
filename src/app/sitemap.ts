import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getCatalog } from "@/lib/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const catalog = getCatalog();
  const url = (path: string) => `${siteConfig.url}${path}`;
  return [
    { url: url("/"), priority: 1 },
    { url: url("/products"), priority: 0.9 },
    ...catalog.categories.map((category) => ({
      url: url(`/categories/${category.slug}`),
      priority: 0.8,
    })),
    ...catalog.products.map((product) => ({
      url: url(`/products/${product.slug}`),
      priority: 0.6,
    })),
    { url: url("/about"), priority: 0.5 },
    { url: url("/faq"), priority: 0.5 },
    { url: url("/contact"), priority: 0.5 },
    { url: url("/privacy"), priority: 0.2 },
  ];
}
