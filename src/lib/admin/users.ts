import { createHash, randomBytes } from "node:crypto";
import { sql, type Db, type Row } from "./db";

/**
 * Admin accounts and sessions. Owners manage accounts; members work on enquiries and suppliers.
 * No Next.js imports here, so it can be tested against PGlite directly (src/lib/admin/session.ts
 * adds the cookie).
 */

export const roles = [
  { id: "owner", label: "Owner" },
  { id: "member", label: "Team member" },
] as const;
export type Role = (typeof roles)[number]["id"];

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
}

/** Sessions last 14 days from sign-in. */
export const SESSION_DAYS = 14;
/**
 * Failed sign-ins allowed within the window: per email, and (higher, as an office shares one
 * address) per network address.
 */
export const LOGIN_LIMIT = { failures: 8, addressFailures: 24, windowMinutes: 15 };

const toUser = (row: Row): AdminUser => ({
  id: String(row.id),
  email: row.email as string,
  name: row.name as string,
  role: row.role === "owner" ? "owner" : "member",
  active: Boolean(row.active),
  mustChangePassword: Boolean(row.must_change_password),
  lastLoginAt: row.last_login_at ? new Date(row.last_login_at as string) : undefined,
  createdAt: new Date(row.created_at as string),
});

export const normaliseEmail = (email: string) => email.trim().toLowerCase();
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
/** Login attempts are counted per email and per address, stored only as hashes. */
export const attemptKey = (kind: "email" | "ip" | "reset-email" | "reset-ip", value: string) =>
  createHash("sha256").update(`${kind}:${value}`).digest("hex");

export async function countUsers(db: Db): Promise<number> {
  const [row] = await db.query(sql`SELECT count(*)::int AS n FROM admin_users`);
  return Number(row?.n ?? 0);
}

export async function listUsers(db: Db): Promise<AdminUser[]> {
  const rows = await db.query(
    sql`SELECT * FROM admin_users ORDER BY active DESC, role = 'owner' DESC, name`,
  );
  return rows.map(toUser);
}

export async function getUser(db: Db, id: string): Promise<AdminUser | undefined> {
  if (!/^\d+$/.test(id)) return undefined;
  const [row] = await db.query(sql`SELECT * FROM admin_users WHERE id = ${id}`);
  return row ? toUser(row) : undefined;
}

/** The account and its password hash, for signing in. */
export async function getCredentials(
  db: Db,
  email: string,
): Promise<{ user: AdminUser; passwordHash: string } | undefined> {
  const [row] = await db.query(
    sql`SELECT * FROM admin_users WHERE email = ${normaliseEmail(email)}`,
  );
  return row ? { user: toUser(row), passwordHash: row.password_hash as string } : undefined;
}

export async function getPasswordHash(db: Db, id: string): Promise<string | undefined> {
  const [row] = await db.query(sql`SELECT password_hash FROM admin_users WHERE id = ${id}`);
  return row?.password_hash as string | undefined;
}

export class DuplicateEmailError extends Error {
  constructor() {
    super("An account with this email already exists.");
  }
}

export async function createUser(
  db: Db,
  input: {
    email: string;
    name: string;
    role: Role;
    passwordHash: string;
    mustChangePassword: boolean;
  },
): Promise<AdminUser> {
  const email = normaliseEmail(input.email);
  const [existing] = await db.query(sql`SELECT 1 FROM admin_users WHERE email = ${email}`);
  if (existing) throw new DuplicateEmailError();
  const [row] = await db.query(sql`
    INSERT INTO admin_users (email, name, role, password_hash, must_change_password)
    VALUES (${email}, ${input.name.trim()}, ${input.role}, ${input.passwordHash}, ${input.mustChangePassword})
    RETURNING *`);
  return toUser(row!);
}

export async function updateUser(
  db: Db,
  id: string,
  changes: { name?: string; role?: Role; active?: boolean },
): Promise<void> {
  await db.query(sql`
    UPDATE admin_users SET
      name = COALESCE(${changes.name?.trim() ?? null}, name),
      role = COALESCE(${changes.role ?? null}, role),
      active = COALESCE(${changes.active ?? null}::boolean, active),
      updated_at = now()
    WHERE id = ${id}`);
  // A deactivated account is signed out everywhere at once.
  if (changes.active === false) await deleteUserSessions(db, id);
}

export async function setPassword(
  db: Db,
  id: string,
  passwordHash: string,
  mustChangePassword: boolean,
): Promise<void> {
  await db.query(sql`
    UPDATE admin_users
    SET password_hash = ${passwordHash}, must_change_password = ${mustChangePassword}, updated_at = now()
    WHERE id = ${id}`);
}

export async function countActiveOwners(db: Db): Promise<number> {
  const [row] = await db.query(
    sql`SELECT count(*)::int AS n FROM admin_users WHERE role = 'owner' AND active`,
  );
  return Number(row?.n ?? 0);
}

/** Starts a session and returns its token (kept only in the cookie; the database holds a hash). */
export async function createSession(
  db: Db,
  userId: string,
  userAgent: string | undefined,
  now = new Date(),
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 86_400_000);
  await db.batch([
    sql`INSERT INTO admin_sessions (token_hash, user_id, expires_at, user_agent)
        VALUES (${hashToken(token)}, ${userId}, ${expiresAt.toISOString()}, ${userAgent?.slice(0, 300) ?? null})`,
    sql`UPDATE admin_users SET last_login_at = ${now.toISOString()} WHERE id = ${userId}`,
    sql`DELETE FROM admin_sessions WHERE expires_at < ${now.toISOString()}`,
  ]);
  return { token, expiresAt };
}

/** The signed-in user for a session token, if the session is current and the account active. */
export async function getSessionUser(
  db: Db,
  token: string,
  now = new Date(),
): Promise<AdminUser | undefined> {
  const [row] = await db.query(sql`
    SELECT u.* FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
    WHERE s.token_hash = ${hashToken(token)} AND s.expires_at > ${now.toISOString()} AND u.active`);
  return row ? toUser(row) : undefined;
}

export async function deleteSession(db: Db, token: string): Promise<void> {
  await db.query(sql`DELETE FROM admin_sessions WHERE token_hash = ${hashToken(token)}`);
}

export async function deleteUserSessions(
  db: Db,
  userId: string,
  keepToken?: string,
): Promise<void> {
  await db.query(sql`
    DELETE FROM admin_sessions
    WHERE user_id = ${userId} AND token_hash <> ${keepToken ? hashToken(keepToken) : ""}`);
}

export async function recordLoginAttempt(db: Db, keys: string[], success: boolean): Promise<void> {
  if (keys.length === 0) return;
  await db.batch(
    keys.map(
      (key) =>
        sql`INSERT INTO admin_login_attempts (key_hash, success) VALUES (${key}, ${success})`,
    ),
  );
}

/** True when any key has `failures` or more recent failed sign-ins. */
export async function isLoginBlocked(
  db: Db,
  keys: string[],
  now = new Date(),
  failures: number = LOGIN_LIMIT.failures,
): Promise<boolean> {
  const since = new Date(now.getTime() - LOGIN_LIMIT.windowMinutes * 60_000).toISOString();
  const rows = await db.query(sql`
    SELECT key_hash, count(*)::int AS n FROM admin_login_attempts
    WHERE key_hash = ANY(${keys}) AND NOT success AND created_at > ${since}
    GROUP BY key_hash`);
  return rows.some((row) => Number(row.n) >= failures);
}

/** Password reset links are valid for an hour and work once. */
export const RESET_MINUTES = 60;
/** Reset emails allowed within the sign-in window: per email, and per network address. */
export const RESET_LIMIT = { perEmail: 3, perAddress: 10 };

/** Starts a password reset and returns its token (sent by email; the database holds a hash). */
export async function createPasswordReset(
  db: Db,
  userId: string,
  now = new Date(),
): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + RESET_MINUTES * 60_000).toISOString();
  await db.batch([
    // Only the newest link works.
    sql`DELETE FROM admin_password_resets WHERE user_id = ${userId}`,
    sql`INSERT INTO admin_password_resets (token_hash, user_id, expires_at)
        VALUES (${hashToken(token)}, ${userId}, ${expiresAt})`,
  ]);
  return token;
}

/** The account a reset link belongs to, if the link is unused, current and the account active. */
export async function findPasswordReset(
  db: Db,
  token: string,
  now = new Date(),
): Promise<AdminUser | undefined> {
  const [row] = await db.query(sql`
    SELECT u.* FROM admin_password_resets r JOIN admin_users u ON u.id = r.user_id
    WHERE r.token_hash = ${hashToken(token)} AND r.used_at IS NULL
      AND r.expires_at > ${now.toISOString()} AND u.active`);
  return row ? toUser(row) : undefined;
}

/**
 * Sets the new password through a reset link, uses the link up and signs the account out
 * everywhere. False when the link is no longer valid.
 */
export async function completePasswordReset(
  db: Db,
  token: string,
  passwordHash: string,
  now = new Date(),
): Promise<boolean> {
  const user = await findPasswordReset(db, token, now);
  if (!user) return false;
  const [updated] = await db.batch([
    sql`UPDATE admin_users SET password_hash = ${passwordHash}, must_change_password = FALSE, updated_at = now()
        WHERE id = (SELECT user_id FROM admin_password_resets
                    WHERE token_hash = ${hashToken(token)} AND used_at IS NULL AND expires_at > ${now.toISOString()})
        RETURNING id`,
    sql`UPDATE admin_password_resets SET used_at = ${now.toISOString()} WHERE token_hash = ${hashToken(token)}`,
    sql`DELETE FROM admin_sessions WHERE user_id = ${user.id}`,
  ]);
  return (updated?.length ?? 0) > 0;
}
