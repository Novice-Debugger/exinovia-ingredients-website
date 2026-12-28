import type { NextConfig } from "next";
import {
  catalogueRedirects,
  legacyCategoryRedirects,
  retiredPageRedirects,
} from "./src/config/legacy-redirects";
import { removedCatalogueRedirects } from "./src/config/catalogue-removed";
import { siteSplitRedirects } from "./src/config/site-split";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // PGlite is the admin's development database only (src/lib/admin/db.ts); never bundle or deploy it.
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingExcludes: { "*": ["node_modules/@electric-sql/pglite/**"] },
  // Supplier spreadsheet imports are uploaded through a server action (admin only).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      ...siteSplitRedirects(),
      ...removedCatalogueRedirects(),
      ...catalogueRedirects(),
      ...legacyCategoryRedirects(),
      ...retiredPageRedirects(),
    ];
  },
  async headers() {
    // Until ALLOW_INDEXING=true (founder release authorisation), every response carries noindex.
    const indexing =
      process.env.ALLOW_INDEXING === "true"
        ? []
        : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [{ source: "/:path*", headers: [...securityHeaders, ...indexing] }];
  },
};

export default nextConfig;
