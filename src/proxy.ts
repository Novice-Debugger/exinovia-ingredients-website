import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

/** Constant-time comparison of two strings (hashing first equalises lengths). */
function safeEqual(a: string, b: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

/**
 * Protects the enquiry inbox (/admin, /api/admin) with HTTP Basic authentication over HTTPS.
 * Credentials: ADMIN_USER (default "admin") and ADMIN_PASSWORD. Without ADMIN_PASSWORD the inbox
 * is disabled entirely (404), so it can never be exposed by accident.
 */
export function proxy(request: NextRequest) {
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
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
