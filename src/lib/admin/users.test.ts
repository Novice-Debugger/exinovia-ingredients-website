import { beforeAll, describe, expect, it } from "vitest";
import { createPGliteDb, joinSql, sql, type Db } from "./db";
import { hashPassword, passwordProblem, temporaryPassword, verifyPassword } from "./password";
import {
  attemptKey,
  countActiveOwners,
  countUsers,
  createSession,
  createUser,
  deleteSession,
  DuplicateEmailError,
  getCredentials,
  getSessionUser,
  isLoginBlocked,
  LOGIN_LIMIT,
  recordLoginAttempt,
  SESSION_DAYS,
  completePasswordReset,
  createPasswordReset,
  findPasswordReset,
  RESET_MINUTES,
  updateUser,
} from "./users";

let db: Db;
beforeAll(async () => {
  db = await createPGliteDb();
}, 60_000);

describe("sql tag", () => {
  it("turns values into numbered parameters and renumbers joined fragments", () => {
    const where = joinSql([sql`a = ${1}`, sql`b = ${"x"}`], " AND ");
    expect(where).toEqual({ text: "a = $1 AND b = $2", params: [1, "x"] });
  });
});

describe("passwords", () => {
  it("verifies the right password only", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash.startsWith("scrypt$16384$8$1$")).toBe(true);
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("correct horse batterY", hash)).toBe(false);
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
  });

  it("rejects short or repetitive passwords and makes usable temporary ones", () => {
    expect(passwordProblem("short")).toMatch(/at least/);
    expect(passwordProblem("aaaaaaaaaaaa")).toMatch(/repetitive/);
    expect(passwordProblem("a fine long pass")).toBeUndefined();
    const temp = temporaryPassword();
    expect(temp).toHaveLength(14);
    expect(passwordProblem(temp)).toBeUndefined();
  });
});

describe("the owner account", () => {
  it("exists from the first migration run and must choose a password", async () => {
    expect(await countUsers(db)).toBe(1);
    const found = await getCredentials(db, "contact@exinovia.com");
    expect(found?.user).toMatchObject({ role: "owner", active: true, mustChangePassword: true });
    expect(found?.passwordHash.startsWith("scrypt$16384$8$1$")).toBe(true);
  });
});

describe("accounts and sessions", () => {
  it("creates accounts with unique, case-insensitive emails", async () => {
    const owner = await createUser(db, {
      email: " Owner@Example.com ",
      name: "Owner",
      role: "owner",
      passwordHash: await hashPassword("owner password 1"),
      mustChangePassword: false,
    });
    expect(owner.email).toBe("owner@example.com");
    expect(await countUsers(db)).toBe(2);
    await expect(
      createUser(db, {
        email: "OWNER@example.com",
        name: "Again",
        role: "member",
        passwordHash: "x",
        mustChangePassword: true,
      }),
    ).rejects.toBeInstanceOf(DuplicateEmailError);
    const found = await getCredentials(db, "owner@EXAMPLE.com");
    expect(found?.user.id).toBe(owner.id);
    expect(await countActiveOwners(db)).toBe(2);
  });

  it("finds the user for a current session only", async () => {
    const member = await createUser(db, {
      email: "member@example.com",
      name: "Member",
      role: "member",
      passwordHash: "x",
      mustChangePassword: true,
    });
    const now = new Date("2026-12-23T10:00:00Z");
    const { token, expiresAt } = await createSession(db, member.id, "test", now);
    expect(expiresAt.getTime() - now.getTime()).toBe(SESSION_DAYS * 86_400_000);
    expect((await getSessionUser(db, token, now))?.email).toBe("member@example.com");
    expect(await getSessionUser(db, token, new Date(expiresAt.getTime() + 1))).toBeUndefined();
    expect(await getSessionUser(db, "wrong-token", now)).toBeUndefined();

    // The database never holds the token itself.
    const stored = await db.query(sql`SELECT token_hash FROM admin_sessions`);
    expect(stored.some((r) => r.token_hash === token)).toBe(false);

    await deleteSession(db, token);
    expect(await getSessionUser(db, token, now)).toBeUndefined();
  });

  it("signs a deactivated account out everywhere", async () => {
    const { user } = (await getCredentials(db, "member@example.com"))!;
    const { token } = await createSession(db, user.id, undefined);
    await updateUser(db, user.id, { active: false });
    expect(await getSessionUser(db, token)).toBeUndefined();
    await updateUser(db, user.id, { active: true, name: "Member Two" });
    expect((await getCredentials(db, "member@example.com"))?.user.name).toBe("Member Two");
  });

  it("blocks sign-in after repeated failures for that email or address", async () => {
    const keys = [attemptKey("email", "x@example.com"), attemptKey("ip", "1.2.3.4")];
    expect(await isLoginBlocked(db, keys)).toBe(false);
    for (let i = 0; i < LOGIN_LIMIT.failures; i++) await recordLoginAttempt(db, [keys[0]!], false);
    expect(await isLoginBlocked(db, keys)).toBe(true);
    expect(await isLoginBlocked(db, [keys[1]!])).toBe(false);
    const later = new Date(Date.now() + (LOGIN_LIMIT.windowMinutes + 1) * 60_000);
    expect(await isLoginBlocked(db, keys, later)).toBe(false);
  });
});

describe("password reset links", () => {
  it("work once, within the hour, and sign the account out everywhere", async () => {
    const { user } = (await getCredentials(db, "owner@example.com"))!;
    const now = new Date();
    const { token: session } = await createSession(db, user.id, undefined, now);
    const first = await createPasswordReset(db, user.id, now);
    const token = await createPasswordReset(db, user.id, now);
    expect(await findPasswordReset(db, first, now)).toBeUndefined(); // only the newest link works
    expect((await findPasswordReset(db, token, now))?.id).toBe(user.id);
    const late = new Date(now.getTime() + RESET_MINUTES * 60_000 + 1);
    expect(await findPasswordReset(db, token, late)).toBeUndefined();

    const newHash = await hashPassword("brand new password");
    expect(await completePasswordReset(db, token, newHash, now)).toBe(true);
    expect(await completePasswordReset(db, token, newHash, now)).toBe(false); // used up
    const after = (await getCredentials(db, "owner@example.com"))!;
    expect(await verifyPassword("brand new password", after.passwordHash)).toBe(true);
    expect(after.user.mustChangePassword).toBe(false);
    expect(await getSessionUser(db, session, now)).toBeUndefined();
  });

  it("do not work for a switched-off account", async () => {
    const { user } = (await getCredentials(db, "member@example.com"))!;
    const token = await createPasswordReset(db, user.id);
    await updateUser(db, user.id, { active: false });
    expect(await findPasswordReset(db, token)).toBeUndefined();
    expect(await completePasswordReset(db, token, "x")).toBe(false);
    await updateUser(db, user.id, { active: true });
  });
});
