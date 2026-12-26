import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import { exchangeCode, gmailProfile, googleConfig, saveAccount } from "@/lib/crm/google";
import { startImport, validImportDate } from "@/lib/crm/mail-import";

const STATE_COOKIE = "exi_google_state";

const back = (request: NextRequest, result: string) =>
  NextResponse.redirect(new URL(`/admin/settings?google=${result}#email-connection`, request.url));

/**
 * Google sends the user back here. The state must match the cookie set for this user, the mailbox
 * must be on the company domain, and Google must have given a refresh token (offline access).
 */
export async function GET(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.redirect(new URL("/admin/login", request.url));
  const config = googleConfig();
  if (!config) return back(request, "not-set-up");
  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value ?? "";
  jar.delete({ name: STATE_COOKIE, path: "/api/admin/google" });
  const params = request.nextUrl.searchParams;
  const [state, userId, importFrom = "", sent = "0"] = expected.split(".");
  if (!state || params.get("state") !== state || userId !== user.id)
    return back(request, "expired");
  if (params.get("error")) return back(request, "cancelled");
  const code = params.get("code");
  if (!code) return back(request, "cancelled");
  try {
    const tokens = await exchangeCode(
      config,
      code,
      new URL("/api/admin/google/callback", request.url).toString(),
    );
    if (!tokens.refresh_token) return back(request, "no-offline-access");
    const profile = await gmailProfile(tokens.access_token);
    const email = profile.emailAddress.toLowerCase();
    if (!email.endsWith(`@${config.allowedDomain}`)) return back(request, "wrong-domain");
    const db = await getDb();
    const accountId = await saveAccount(db, config, {
      userId: user.id,
      email,
      refreshToken: tokens.refresh_token,
      accessToken: tokens.access_token,
      expiresIn: tokens.expires_in,
      scope: tokens.scope,
    });
    if (validImportDate(importFrom)) {
      await startImport(db, accountId, importFrom, sent === "1");
      return back(request, "connected-import");
    }
    return back(request, "connected");
  } catch (error) {
    console.error("[crm] Google sign-in failed", error instanceof Error ? error.message : error);
    return back(request, "failed");
  }
}
