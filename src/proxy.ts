import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { CATALOGUE_PATH, productHref } from "@/lib/catalog/links";

/** Constant-time comparison of two strings (hashing first equalises lengths). */
function safeEqual(a: string, b: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function proxy(request: NextRequest) {
  return request.nextUrl.pathname.startsWith(`${CATALOGUE_PATH}/`)
    ? checkCatalogueAddress(request)
    : protectInbox(request);
}

/**
 * Catalogue pages start streaming before they can report a missing ingredient, which would answer
 * 200. Deciding here gives unknown addresses a real 404, and sends an ingredient requested under
 * the wrong category to its own address.
 */
function checkCatalogueAddress(request: NextRequest) {
  const [category = "", slug] = request.nextUrl.pathname
    .slice(CATALOGUE_PATH.length + 1)
    .split("/");
  const catalog = getCatalog();
  const product = slug ? catalog.getProduct(slug) : undefined;
  if (product && product.category !== category) {
    return NextResponse.redirect(new URL(productHref(product), request.url), 308);
  }
  if (product || (!slug && catalog.getSegment(category))) return NextResponse.next();
  return NextResponse.rewrite(new URL("/not-found", request.url), { status: 404 });
}

/**
 * Protects the enquiry inbox (/admin, /api/admin) with HTTP Basic authentication over HTTPS.
 * Credentials: ADMIN_USER (default "admin") and ADMIN_PASSWORD. Without ADMIN_PASSWORD the inbox
 * is disabled entirely (404), so it can never be exposed by accident.
 */
function protectInbox(request: NextRequest) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return new NextResponse("Not found", { status: 404 });
  const user = process.env.ADMIN_USER?.trim() || "admin";

  const header = request.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
    const separator = decoded.indexOf(":");
    const suppliedUser = separator >= 0 ? decoded.slice(0, separator) : "";
    const suppliedPassword = separator >= 0 ? decoded.slice(separator + 1) : "";
    if (safeEqual(suppliedUser, user) && safeEqual(suppliedPassword, password)) {
      const headers = new Headers(request.headers);
      headers.set("x-admin-user", suppliedUser);
      const response = NextResponse.next({ request: { headers } });
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
  }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Exinovia enquiry inbox", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/ingredients/:category/:slug?"],
};
