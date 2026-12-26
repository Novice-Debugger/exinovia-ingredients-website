import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { apiUser } from "@/lib/admin/session";
import { authUrl, googleConfig } from "@/lib/crm/google";
import { validImportDate } from "@/lib/crm/mail-import";

const OAUTH_STATE_COOKIE = "exi_google_state";

/**
 * Starts "Connect my Google mailbox": a state cookie against forged callbacks, then Google. The
 * form may pick a date to bring in older mail from ("from", YYYY-MM-DD, and "sent" for sent mail
 * too). The choice rides in the same cookie and the import starts once Google has said yes.
 */
export async function GET(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.redirect(new URL("/admin/login", request.url));
  const config = googleConfig();
  if (!config)
    return NextResponse.redirect(
      new URL("/admin/settings?google=not-set-up#email-connection", request.url),
    );
  const state = randomBytes(24).toString("base64url");
  const params = request.nextUrl.searchParams;
  const from = params.get("from") ?? "";
  const importFrom = validImportDate(from) ? from : "";
  const sent = params.get("sent") === "yes" ? "1" : "0";
  const hint = (params.get("hint") ?? "").trim().toLowerCase().slice(0, 200);
  (await cookies()).set(OAUTH_STATE_COOKIE, `${state}.${user.id}.${importFrom}.${sent}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/admin/google",
    maxAge: 600,
  });
  return NextResponse.redirect(
    authUrl(config, {
      redirectUri: new URL("/api/admin/google/callback", request.url).toString(),
      state,
      // Reconnecting a mailbox suggests that mailbox's Google account (e.g. contact@).
      loginHint: hint && hint.endsWith(`@${config.allowedDomain}`) ? hint : user.email,
    }),
  );
}
