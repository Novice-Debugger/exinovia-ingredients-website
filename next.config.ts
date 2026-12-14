import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";
import { legacyCategoryRedirects } from "./src/config/legacy-redirects";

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
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    const file = join(process.cwd(), "content/catalog/categories.json");
    return legacyCategoryRedirects(JSON.parse(readFileSync(file, "utf8")));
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
