import { resolveCrmUrl, resolveSitePart, resolveSiteUrl } from "./site";

type Env = Record<string, string | undefined>;

interface SplitRedirect {
  source: string;
  destination: string;
  permanent: false;
}

/**
 * Imported by next.config.ts, so this file must only use relative imports.
 *
 * Redirects that keep each half of the app on its own domain when the website and the CRM run as
 * two Vercel projects (see resolveSitePart). They are fixed when each project builds, so they cost
 * nothing per request.
 *
 * - Website: anything under /admin, /api/admin or /api/cron goes to the same address on the CRM
 *   domain, so the CRM is never served from the website.
 * - CRM: the home page opens the CRM; any other page address (no file extension) goes to the same
 *   address on the website. Files such as robots.txt, the icon and brand images stay, because
 *   CRM pages and quotations use them.
 */
export function siteSplitRedirects(env: Env = process.env): SplitRedirect[] {
  const part = resolveSitePart(env);
  if (part === "website") {
    const crm = resolveCrmUrl(env);
    return [
      { source: "/admin", destination: `${crm}/admin`, permanent: false },
      { source: "/admin/:path*", destination: `${crm}/admin/:path*`, permanent: false },
      { source: "/api/admin/:path*", destination: `${crm}/api/admin/:path*`, permanent: false },
      { source: "/api/cron/:path*", destination: `${crm}/api/cron/:path*`, permanent: false },
    ];
  }
  if (part === "crm") {
    const site = resolveSiteUrl(env);
    return [
      { source: "/", destination: "/admin", permanent: false },
      {
        source: "/:path((?!admin(?:/|$)|api/|_next/)[^.]+)",
        destination: `${site}/:path`,
        permanent: false,
      },
    ];
  }
  return [];
}
