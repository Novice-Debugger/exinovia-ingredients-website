import { createHash } from "node:crypto";

/**
 * Salted, truncated hash of the client IP, stored only for rate limiting (no raw IPs are kept).
 * On Vercel the client IP is the first entry of x-forwarded-for.
 */
export function hashClientIp(headers: Headers, salt: string): string {
  const ip =
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    "unknown";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}
