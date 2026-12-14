type Env = Record<string, string | undefined>;

/**
 * Public base URL used for canonical links, the sitemap, robots.txt and structured data.
 *
 * 1. NEXT_PUBLIC_SITE_URL, when set explicitly (e.g. https://www.exinovia.com).
 * 2. On Vercel, the project's production domain (VERCEL_PROJECT_PRODUCTION_URL). Vercel sets this
 *    automatically and switches it to the custom domain once one is attached, so preview
 *    deployments also point search engines at production.
 * 3. Local development fallback.
 */
export function resolveSiteUrl(env: Env = process.env): string {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercelProduction = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const url =
    explicit || (vercelProduction ? `https://${vercelProduction}` : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}

/**
 * Search engines may index the site only when ALLOW_INDEXING=true. Until the founder authorises
 * the public release (Website Blueprint gate RG07), every page carries a noindex signal.
 */
export function resolveAllowIndexing(env: Env = process.env): boolean {
  return env.ALLOW_INDEXING?.trim() === "true";
}

/**
 * Site-level technical settings. Business details live in `content/company.ts`.
 */
export const siteConfig = {
  url: resolveSiteUrl(),
  allowIndexing: resolveAllowIndexing(),
  locale: "en_IN",
  features: {
    /** Floating WhatsApp button (needs `company.contact.whatsapp`). */
    whatsappButton: true,
  },
} as const;
