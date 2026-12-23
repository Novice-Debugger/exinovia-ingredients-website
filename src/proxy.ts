import { NextResponse, type NextRequest } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { CATALOGUE_PATH, productHref } from "@/lib/catalog/links";

/** Kept in step with SESSION_COOKIE in src/lib/admin/session.ts (the proxy avoids its imports). */
const SESSION_COOKIE = "exi_admin_session";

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
 * First filter for the admin (/admin, /api/admin). Without ADMIN_PASSWORD the admin is disabled
 * entirely (404), so it can never be exposed by accident; the password is also the one-time setup
 * code for the owner account. Visitors without a session cookie are sent to sign in. The session
 * itself is checked by every admin page, action and API route (src/lib/admin/session.ts).
 */
function protectInbox(request: NextRequest) {
  if (!process.env.ADMIN_PASSWORD) return new NextResponse("Not found", { status: 404 });
  const { pathname, search } = request.nextUrl;
  const open = ["/admin/login", "/admin/setup", "/admin/forgot", "/admin/reset"].includes(pathname);
  if (!open && !request.cookies.has(SESSION_COOKIE)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ ok: false, message: "Sign in again." }, { status: 401 });
    }
    const login = new URL("/admin/login", request.url);
    if (pathname !== "/admin") login.searchParams.set("next", pathname + search);
    return NextResponse.redirect(login);
  }
  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/ingredients/:category/:slug?"],
};
