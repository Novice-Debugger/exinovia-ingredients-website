import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { apiUser } from "@/lib/admin/session";
import { authUrl, googleConfig } from "@/lib/crm/google";

const OAUTH_STATE_COOKIE = "exi_google_state";

/** Starts "Connect my Google mailbox": a state cookie against forged callbacks, then Google. */
export async function GET(request: NextRequest) {
  const user = await apiUser();
  if (!user) return NextResponse.redirect(new URL("/admin/login", request.url));
  const config = googleConfig();
  if (!config)
    return NextResponse.redirect(
      new URL("/admin/settings?google=not-set-up#email-connection", request.url),
    );
  const state = randomBytes(24).toString("base64url");
  (await cookies()).set(OAUTH_STATE_COOKIE, `${state}.${user.id}`, {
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
      loginHint: user.email,
    }),
  );
}
