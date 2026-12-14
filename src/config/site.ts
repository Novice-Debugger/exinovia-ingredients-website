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
 * Site-level technical settings. Business details live in `content/company.ts`.
 */
export const siteConfig = {
  url: resolveSiteUrl(),
  locale: "en_IN",
  features: {
    /** Floating WhatsApp button (needs `company.contact.whatsapp`). */
    whatsappButton: true,
  },
} as const;
