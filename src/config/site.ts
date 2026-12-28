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
 * Which half of the app this deployment serves. The website and the CRM are two Vercel projects
 * built from the same code, each on its own domain (SITE_PART=website / SITE_PART=crm). Unset
 * means both halves on one domain: local development, and the single-project setup.
 */
export type SitePart = "website" | "crm" | "all";

export function resolveSitePart(env: Env = process.env): SitePart {
  const part = env.SITE_PART?.trim().toLowerCase();
  return part === "website" || part === "crm" ? part : "all";
}

/**
 * Base URL of the CRM, used for links that lead into it (password resets, enquiry notifications).
 * CRM_URL when set (e.g. https://exinoviacrm.com), otherwise the same domain as the website.
 */
export function resolveCrmUrl(env: Env = process.env): string {
  const explicit = env.CRM_URL?.trim();
  return explicit ? explicit.replace(/\/+$/, "") : resolveSiteUrl(env);
}

/**
 * Site-level technical settings. Business details live in `content/company.ts`.
 */
export const siteConfig = {
  url: resolveSiteUrl(),
  crmUrl: resolveCrmUrl(),
  part: resolveSitePart(),
  allowIndexing: resolveAllowIndexing(),
  locale: "en_IN",
  features: {
    /** Floating WhatsApp button (needs `company.contact.whatsapp`). */
    whatsappButton: true,
  },
} as const;
