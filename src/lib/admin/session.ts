import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "./db";
import {
  createSession,
  deleteSession,
  getSessionUser,
  SESSION_DAYS,
  type AdminUser,
} from "./users";

/**
 * The admin's Data Access Layer for sign-in state. Every admin page, server action and API route
 * calls requireUser() or requireOwner() itself; src/proxy.ts only redirects visitors without a
 * session cookie, as a first filter.
 */
export const SESSION_COOKIE = "exi_admin_session";

/** The signed-in user, read once per request. */
export const currentUser = cache(async (): Promise<AdminUser | undefined> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return undefined;
  return getSessionUser(await getDb(), token);
});

/** The signed-in user, or a redirect to the sign-in page. New passwords are chosen first. */
export async function requireUser(options: { allowPasswordChange?: boolean } = {}) {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (user.mustChangePassword && !options.allowPasswordChange) redirect("/admin/account?welcome=1");
  return user;
}

/** Owners only: others are sent back to the inbox. */
export async function requireOwner() {
  const user = await requireUser();
  if (user.role !== "owner") redirect("/admin/enquiries");
  return user;
}

/** For API routes: the user, or undefined (answer 401). */
export async function apiUser(): Promise<AdminUser | undefined> {
  const user = await currentUser();
  return user && !user.mustChangePassword ? user : undefined;
}

export async function startSession(userId: string) {
  const userAgent = (await headers()).get("user-agent") ?? undefined;
  const { token, expiresAt } = await createSession(await getDb(), userId, userAgent);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(await getDb(), token);
  jar.delete(SESSION_COOKIE);
}

export async function currentToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}
