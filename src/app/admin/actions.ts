"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { refresh, revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import {
  DUMMY_HASH,
  hashPassword,
  passwordProblem,
  temporaryPassword,
  verifyPassword,
} from "@/lib/admin/password";
import {
  currentToken,
  endSession,
  requireOwner,
  requireUser,
  startSession,
} from "@/lib/admin/session";
import {
  attemptKey,
  completePasswordReset,
  countActiveOwners,
  countUsers,
  createPasswordReset,
  createUser,
  deleteUserSessions,
  DuplicateEmailError,
  getCredentials,
  getPasswordHash,
  getUser,
  isLoginBlocked,
  LOGIN_LIMIT,
  recordLoginAttempt,
  RESET_LIMIT,
  RESET_MINUTES,
  setPassword,
  updateUser,
} from "@/lib/admin/users";
import { siteConfig } from "@/config/site";
import { hashClientIp } from "@/lib/enquiry/client-hash";
import { createMailer, readMailSettings } from "@/lib/mail";

/*
 * Admin sign-in and account management. Each action checks who is signed in itself (never trust
 * the form), and returns a FormState for <ActionForm> or redirects.
 */

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
const fail = (message: string): FormState => ({ ok: false, message });
const email = z.email().max(200);

/** The admin menu (in the layout) depends on who is signed in: redraw it after sign-in changes. */
const signedInChanged = () => revalidatePath("/admin", "layout");

function sameText(a: string, b: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

/** Only paths inside the admin, so a link cannot send someone elsewhere after signing in. */
const safeNext = (value: string) =>
  /^\/admin(\/[\w\-/?=&%.]*)?$/.test(value) && !value.startsWith("//") ? value : "/admin/enquiries";

export async function login(_: FormState, data: FormData): Promise<FormState> {
  const address = text(data, "email").toLowerCase();
  const password = String(data.get("password") ?? "");
  if (!address || !password) return fail("Enter your email and password.");

  const db = await getDb();
  const ip = hashClientIp(await headers(), process.env.IP_HASH_SALT ?? "exinovia-admin");
  const keys = { email: attemptKey("email", address), ip: attemptKey("ip", ip) };
  if (
    (await isLoginBlocked(db, [keys.email])) ||
    (await isLoginBlocked(db, [keys.ip], new Date(), LOGIN_LIMIT.addressFailures))
  ) {
    return fail(
      `Too many attempts. Wait ${LOGIN_LIMIT.windowMinutes} minutes, or ask the owner to reset your password.`,
    );
  }

  const found = await getCredentials(db, address);
  // Check a password either way, so a wrong email takes as long as a wrong password.
  const valid = await verifyPassword(password, found?.passwordHash ?? DUMMY_HASH);
  if (!found || !valid || !found.user.active) {
    await recordLoginAttempt(db, [keys.email, keys.ip], false);
    return fail("That email and password do not match an active account.");
  }
  await recordLoginAttempt(db, [keys.email, keys.ip], true);
  await startSession(found.user.id);
  signedInChanged();
  redirect(
    found.user.mustChangePassword ? "/admin/account?welcome=1" : safeNext(text(data, "next")),
  );
}

export async function logout() {
  await endSession();
  signedInChanged();
  redirect("/admin/login");
}

/** First run only: creates the owner account, confirmed with the ADMIN_PASSWORD setup code. */
export async function setupOwner(_: FormState, data: FormData): Promise<FormState> {
  const db = await getDb();
  if ((await countUsers(db)) > 0) return fail("Setup is already complete. Sign in instead.");
  const code = process.env.ADMIN_PASSWORD ?? "";
  if (!code || !sameText(String(data.get("code") ?? ""), code))
    return fail("The setup code is not right. It is the ADMIN_PASSWORD set in Vercel.");

  const name = text(data, "name");
  const address = text(data, "email");
  const password = String(data.get("password") ?? "");
  if (!name) return fail("Enter your name.");
  if (!email.safeParse(address).success) return fail("Enter a valid email address.");
  const problem = passwordProblem(password);
  if (problem) return fail(problem);
  if (password !== data.get("confirm")) return fail("The two passwords do not match.");

  const user = await createUser(db, {
    email: address,
    name,
    role: "owner",
    passwordHash: await hashPassword(password),
    mustChangePassword: false,
  });
  await startSession(user.id);
  signedInChanged();
  redirect("/admin/users");
}

export async function changePassword(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser({ allowPasswordChange: true });
  const db = await getDb();
  const current = String(data.get("current") ?? "");
  const next = String(data.get("password") ?? "");
  const stored = await getPasswordHash(db, user.id);
  if (!stored || !(await verifyPassword(current, stored)))
    return fail("Your current password is not right.");
  const problem = passwordProblem(next);
  if (problem) return fail(problem);
  if (next !== data.get("confirm")) return fail("The two new passwords do not match.");
  if (next === current) return fail("Choose a password different from the current one.");

  await setPassword(db, user.id, await hashPassword(next), false);
  // Sign out every other device; this one stays signed in.
  await deleteUserSessions(db, user.id, await currentToken());
  if (user.mustChangePassword) {
    signedInChanged();
    redirect("/admin/enquiries");
  }
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}

export async function updateProfile(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = text(data, "name");
  if (!name || name.length > 120) return fail("Enter your name (up to 120 characters).");
  await updateUser(await getDb(), user.id, { name });
  refresh();
  return { ok: true, message: "Name saved." };
}

/** Owner: adds a team member with a temporary password, shown once to share with them. */
export async function addUser(_: FormState, data: FormData): Promise<FormState> {
  await requireOwner();
  const name = text(data, "name");
  const address = text(data, "email");
  const role = data.get("role") === "owner" ? "owner" : "member";
  if (!name || name.length > 120) return fail("Enter their name (up to 120 characters).");
  if (!email.safeParse(address).success) return fail("Enter a valid email address.");
  const temp = temporaryPassword();
  try {
    await createUser(await getDb(), {
      email: address,
      name,
      role,
      passwordHash: await hashPassword(temp),
      mustChangePassword: true,
    });
  } catch (error) {
    if (error instanceof DuplicateEmailError) return fail(error.message);
    throw error;
  }
  refresh();
  return {
    ok: true,
    message: `Account created for ${name}. Share this temporary password with them; they choose their own when they first sign in. It is shown only once.`,
    secret: temp,
  };
}

/** Owner: gives someone a new temporary password and signs them out everywhere. */
export async function resetUserPassword(_: FormState, data: FormData): Promise<FormState> {
  const owner = await requireOwner();
  const db = await getDb();
  const target = await getUser(db, text(data, "id"));
  if (!target) return fail("Account not found.");
  if (target.id === owner.id) return fail("Change your own password on the My account page.");
  const temp = temporaryPassword();
  await setPassword(db, target.id, await hashPassword(temp), true);
  await deleteUserSessions(db, target.id);
  refresh();
  return {
    ok: true,
    message: `New temporary password for ${target.name}. It is shown only once.`,
    secret: temp,
  };
}

/** Owner: changes someone's role or switches their account off/on. */
export async function updateTeamMember(_: FormState, data: FormData): Promise<FormState> {
  const owner = await requireOwner();
  const db = await getDb();
  const target = await getUser(db, text(data, "id"));
  if (!target) return fail("Account not found.");
  if (target.id === owner.id) return fail("You cannot change your own role or access.");
  const role =
    data.get("role") === "owner" ? "owner" : data.get("role") === "member" ? "member" : undefined;
  const active =
    data.get("active") === "true" ? true : data.get("active") === "false" ? false : undefined;
  const losesOwner =
    target.role === "owner" && target.active && (role === "member" || active === false);
  if (losesOwner && (await countActiveOwners(db)) <= 1)
    return fail("Keep at least one active owner.");
  await updateUser(db, target.id, { role, active });
  refresh();
  return { ok: true, message: `${target.name} updated.` };
}

const RESET_SENT =
  "If that email belongs to an active account, a reset link is on its way. It works once, for the next hour. Check the spam folder if it does not arrive.";

/**
 * "Forgot password?": emails a one-time reset link. The answer is the same whether or not the
 * email has an account, so the form cannot be used to find out who has one.
 */
export async function requestPasswordReset(_: FormState, data: FormData): Promise<FormState> {
  const address = text(data, "email").toLowerCase();
  if (!email.safeParse(address).success) return fail("Enter a valid email address.");

  const db = await getDb();
  const ip = hashClientIp(await headers(), process.env.IP_HASH_SALT ?? "exinovia-admin");
  const keys = { email: attemptKey("reset-email", address), ip: attemptKey("reset-ip", ip) };
  const now = new Date();
  if (
    (await isLoginBlocked(db, [keys.email], now, RESET_LIMIT.perEmail)) ||
    (await isLoginBlocked(db, [keys.ip], now, RESET_LIMIT.perAddress))
  ) {
    return { ok: true, message: RESET_SENT };
  }
  // Counted as "failures" so the sign-in limits apply to reset emails too.
  await recordLoginAttempt(db, [keys.email, keys.ip], false);

  const found = await getCredentials(db, address);
  if (found?.user.active) {
    const token = await createPasswordReset(db, found.user.id, now);
    const link = `${siteConfig.crmUrl}/admin/reset?token=${encodeURIComponent(token)}`;
    try {
      const settings = readMailSettings();
      await createMailer(settings.provider).send({
        to: [found.user.email],
        from: settings.from,
        subject: "Reset your Exinovia admin password",
        text: [
          `Hello ${found.user.name},`,
          "",
          "Someone asked to reset the password for your Exinovia admin account. To choose a new password, open this link:",
          link,
          "",
          `The link works once and expires in ${RESET_MINUTES} minutes. If you did not ask for this, ignore this email; your password stays the same.`,
        ].join("\n"),
        html: `<p>Hello ${escapeHtml(found.user.name)},</p>
<p>Someone asked to reset the password for your Exinovia admin account. To choose a new password, use this link:</p>
<p><a href="${link}">Choose a new password</a></p>
<p>The link works once and expires in ${RESET_MINUTES} minutes. If you did not ask for this, ignore this email; your password stays the same.</p>`,
      });
    } catch (error) {
      console.error("[admin] password reset email failed", error);
    }
  }
  return { ok: true, message: RESET_SENT };
}

/** Sets a new password from a reset link, then sends the user to sign in with it. */
export async function resetPassword(_: FormState, data: FormData): Promise<FormState> {
  const token = text(data, "token");
  const password = String(data.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return fail(problem);
  if (password !== data.get("confirm")) return fail("The two passwords do not match.");
  const done = await completePasswordReset(await getDb(), token, await hashPassword(password));
  if (!done) return fail("This reset link has expired or was already used. Ask for a new one.");
  redirect("/admin/login?reset=1");
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}
