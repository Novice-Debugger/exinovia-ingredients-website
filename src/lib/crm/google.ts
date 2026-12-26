import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { sql, type Db, type Row } from "@/lib/admin/db";
import type { MailMessage, Mailer, SentMail } from "@/lib/mail";

/**
 * Google Workspace mailboxes through the Gmail API. Each team member signs in with their own
 * @exinovia.com Google account (OAuth, an "Internal" app in Google Cloud, so no Google review is
 * needed); the owner connects contact@exinovia.com, which is the shared mailbox the CRM sends
 * from. Refresh tokens are stored encrypted (AES-256-GCM with MAIL_TOKEN_KEY).
 *
 * Environment: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, MAIL_TOKEN_KEY (any long random string),
 * optional GOOGLE_ALLOWED_DOMAIN (default exinovia.com) and CRM_SHARED_MAILBOX
 * (default contact@exinovia.com).
 */

type Env = Record<string, string | undefined>;

/** Lets Flag and Mark unread in the CRM change the same email in Gmail (labels only). */
export const GMAIL_MODIFY_SCOPE = "https://www.googleapis.com/auth/gmail.modify";

export const GMAIL_SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
  GMAIL_MODIFY_SCOPE,
];

/** Whether the permissions Google granted include changing labels (read, starred). */
export const canModify = (scopes: string) => scopes.split(/\s+/).includes(GMAIL_MODIFY_SCOPE);

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  tokenKey: Buffer;
  allowedDomain: string;
  sharedMailbox: string;
}

/**
 * Values pasted into Vercel sometimes pick up quote marks, or become links on the way (an
 * "http://" in front and a "/" at the end). Neither is ever part of a Google ID or secret.
 */
export function cleanEnvValue(value: string | undefined): string {
  return (value ?? "")
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "")
    .trim();
}

export function googleConfig(env: Env = process.env): GoogleConfig | undefined {
  const clientId = cleanEnvValue(env.GOOGLE_CLIENT_ID);
  const clientSecret = cleanEnvValue(env.GOOGLE_CLIENT_SECRET);
  const key = cleanEnvValue(env.MAIL_TOKEN_KEY);
  if (!clientId || !clientSecret || !key || key.length < 16) return undefined;
  return {
    clientId,
    clientSecret,
    tokenKey: createHash("sha256").update(key).digest(),
    allowedDomain: (env.GOOGLE_ALLOWED_DOMAIN?.trim() || "exinovia.com").toLowerCase(),
    sharedMailbox: (env.CRM_SHARED_MAILBOX?.trim() || "contact@exinovia.com").toLowerCase(),
  };
}

export const sharedMailboxAddress = (env: Env = process.env) =>
  (env.CRM_SHARED_MAILBOX?.trim() || "contact@exinovia.com").toLowerCase();

/* ---------- Token encryption ---------- */

export function encryptToken(plain: string, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    data.toString("base64url"),
  ].join(".");
}

export function decryptToken(sealed: string, key: Buffer) {
  const [version, iv, tag, data] = sealed.split(".");
  if (version !== "v1" || !iv || !tag || !data) throw new Error("Unreadable token.");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

/* ---------- OAuth ---------- */

export function authUrl(
  config: GoogleConfig,
  options: { redirectUri: string; state: string; loginHint?: string },
) {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: options.redirectUri,
    response_type: "code",
    scope: GMAIL_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state: options.state,
    hd: config.allowedDomain,
  });
  if (options.loginHint) params.set("login_hint", options.loginHint);
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export class GoogleError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "GoogleError";
  }
}

async function tokenRequest(body: Record<string, string>, fetchImpl: typeof fetch) {
  const response = await fetchImpl("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok)
    throw new GoogleError(
      `Google sign-in failed: ${String(data.error_description ?? data.error ?? response.status)}`,
      response.status,
    );
  return data as {
    access_token: string;
    expires_in: number;
    refresh_token?: string;
    scope?: string;
  };
}

export async function exchangeCode(
  config: GoogleConfig,
  code: string,
  redirectUri: string,
  fetchImpl: typeof fetch = fetch,
) {
  return tokenRequest(
    {
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    },
    fetchImpl,
  );
}

/* ---------- Gmail API ---------- */

const GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me";

const GMAIL_TIMEOUT_MS = 25_000;

async function gmailFetch<T>(
  token: string,
  path: string,
  init: RequestInit = {},
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  const response = await fetchImpl(`${GMAIL}${path}`, {
    // A Gmail call that hangs would otherwise hold a step until the host stops it.
    signal: AbortSignal.timeout(GMAIL_TIMEOUT_MS),
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new GoogleError(
      `Gmail responded ${response.status}: ${detail.slice(0, 200)}`,
      response.status,
    );
  }
  return (await response.json()) as T;
}

/** One page of message ids matching a Gmail search, newest first. */
export async function gmailListPage(
  token: string,
  query: string,
  options: { max?: number; pageToken?: string; fetchImpl?: typeof fetch } = {},
): Promise<{ messages: { id: string; threadId: string }[]; nextPageToken?: string }> {
  const params = new URLSearchParams({ q: query, maxResults: String(options.max ?? 500) });
  if (options.pageToken) params.set("pageToken", options.pageToken);
  const data = await gmailFetch<{
    messages?: { id: string; threadId: string }[];
    nextPageToken?: string;
  }>(token, `/messages?${params}`, {}, options.fetchImpl);
  return { messages: data.messages ?? [], nextPageToken: data.nextPageToken || undefined };
}

/** Adds and removes labels on one message: UNREAD for Mark unread, STARRED for Flag. */
export async function gmailModify(
  token: string,
  id: string,
  change: { add?: string[]; remove?: string[] },
  fetchImpl?: typeof fetch,
) {
  await gmailFetch<{ id: string }>(
    token,
    `/messages/${encodeURIComponent(id)}/modify`,
    {
      method: "POST",
      body: JSON.stringify({
        addLabelIds: change.add ?? [],
        removeLabelIds: change.remove ?? [],
      }),
    },
    fetchImpl,
  );
}

export const gmailProfile = (token: string, fetchImpl?: typeof fetch) =>
  gmailFetch<{ emailAddress: string; historyId: string }>(token, "/profile", {}, fetchImpl);

export async function gmailList(
  token: string,
  query: string,
  max = 50,
  fetchImpl?: typeof fetch,
): Promise<{ id: string; threadId: string }[]> {
  const params = new URLSearchParams({ q: query, maxResults: String(max) });
  const data = await gmailFetch<{ messages?: { id: string; threadId: string }[] }>(
    token,
    `/messages?${params}`,
    {},
    fetchImpl,
  );
  return data.messages ?? [];
}

export async function gmailRaw(token: string, id: string, fetchImpl?: typeof fetch) {
  const data = await gmailFetch<{
    id: string;
    threadId: string;
    labelIds?: string[];
    internalDate?: string;
    raw: string;
  }>(token, `/messages/${encodeURIComponent(id)}?format=raw`, {}, fetchImpl);
  return { ...data, bytes: new Uint8Array(Buffer.from(data.raw, "base64url")) };
}

/** Builds the raw RFC 822 message for Gmail with nodemailer's composer. */
export async function buildRaw(message: MailMessage): Promise<Buffer> {
  const { default: MailComposer } = await import("nodemailer/lib/mail-composer");
  const node = new MailComposer({
    from: message.from,
    to: message.to,
    cc: message.cc,
    replyTo: message.replyTo,
    subject: message.subject,
    text: message.text,
    html: message.html,
    messageId: message.messageId,
    inReplyTo: message.inReplyTo,
    references: message.references,
    attachments: message.attachments?.map((a) => ({
      filename: a.filename,
      content: Buffer.from(a.content),
      contentType: a.contentType,
    })),
  }).compile();
  return new Promise((resolve, reject) =>
    node.build((error, raw) => (error ? reject(error) : resolve(raw))),
  );
}

export async function gmailSend(
  token: string,
  message: MailMessage,
  fetchImpl?: typeof fetch,
): Promise<SentMail> {
  const raw = (await buildRaw(message)).toString("base64url");
  const data = await gmailFetch<{ id: string; threadId: string }>(
    token,
    "/messages/send",
    {
      method: "POST",
      body: JSON.stringify({ raw, ...(message.threadId ? { threadId: message.threadId } : {}) }),
    },
    fetchImpl,
  );
  return { id: data.id, threadId: data.threadId };
}

/* ---------- Connected mailboxes ---------- */

export interface MailAccount {
  id: string;
  userId?: string;
  userName?: string;
  email: string;
  shared: boolean;
  scan: boolean;
  lastSyncedAt?: Date;
  lastError: string;
  connectedAt: Date;
  import: MailImport;
  /** Flag and Mark unread also change Gmail (the mailbox granted gmail.modify). */
  canModify: boolean;
}

export type MailImportState = "none" | "listing" | "importing" | "done" | "stopped";

export interface MailImport {
  state: MailImportState;
  from?: string;
  includeSent: boolean;
  total: number;
  done: number;
  stored: number;
  /** Messages skipped after several tries (too large or unreadable); they stay in Gmail. */
  skipped: number;
  error: string;
  finishedAt?: Date;
}

const importStates: MailImportState[] = ["none", "listing", "importing", "done", "stopped"];

const toAccount = (row: Row): MailAccount => ({
  id: String(row.id),
  userId: row.user_id === null || row.user_id === undefined ? undefined : String(row.user_id),
  userName: (row.user_name as string | null) ?? undefined,
  email: String(row.email),
  shared: row.shared === true,
  scan: row.scan === true,
  lastSyncedAt: row.last_synced_at ? new Date(row.last_synced_at as string) : undefined,
  lastError: String(row.last_error ?? ""),
  connectedAt: new Date(row.connected_at as string),
  canModify: canModify(String(row.scopes ?? "")),
  import: {
    state: importStates.includes(row.import_state as MailImportState)
      ? (row.import_state as MailImportState)
      : "none",
    from: row.import_from ? String(row.import_from).slice(0, 10) : undefined,
    includeSent: row.import_sent !== false,
    total: Number(row.import_total ?? 0),
    done: Number(row.import_done ?? 0),
    stored: Number(row.import_stored ?? 0),
    skipped: Number(row.import_skipped ?? 0),
    error: String(row.import_error ?? ""),
    finishedAt: row.import_finished_at ? new Date(row.import_finished_at as string) : undefined,
  },
});

export async function listAccounts(db: Db): Promise<MailAccount[]> {
  const rows = await db.query(sql`
    SELECT a.*, u.name AS user_name FROM mail_accounts a LEFT JOIN admin_users u ON u.id = a.user_id
    ORDER BY a.shared DESC, a.email`);
  return rows.map(toAccount);
}

export async function sharedAccount(db: Db): Promise<MailAccount | undefined> {
  const [row] = await db.query(sql`
    SELECT a.*, u.name AS user_name FROM mail_accounts a LEFT JOIN admin_users u ON u.id = a.user_id
    WHERE a.shared ORDER BY a.connected_at DESC LIMIT 1`);
  return row ? toAccount(row) : undefined;
}

/** Saves a mailbox after sign-in. The shared mailbox is scanned from the start; others opt in. */
export async function saveAccount(
  db: Db,
  config: GoogleConfig,
  input: {
    userId: string;
    email: string;
    refreshToken: string;
    accessToken: string;
    expiresIn: number;
    /** The permissions Google granted, space separated. */
    scope?: string;
  },
) {
  const email = input.email.toLowerCase();
  const shared = email === config.sharedMailbox;
  const sealed = encryptToken(input.refreshToken, config.tokenKey);
  const expires = new Date(Date.now() + (input.expiresIn - 60) * 1000).toISOString();
  const [row] = await db.query(sql`
    INSERT INTO mail_accounts (user_id, email, refresh_token, access_token, access_expires_at, shared, scan,
      scopes)
    VALUES (${input.userId}, ${email}, ${sealed}, ${encryptToken(input.accessToken, config.tokenKey)},
      ${expires}, ${shared}, ${shared}, ${input.scope ?? ""})
    ON CONFLICT (email) DO UPDATE SET user_id = EXCLUDED.user_id, refresh_token = EXCLUDED.refresh_token,
      access_token = EXCLUDED.access_token, access_expires_at = EXCLUDED.access_expires_at,
      shared = EXCLUDED.shared, scopes = EXCLUDED.scopes, last_error = '', connected_at = now()
    RETURNING id`);
  return String(row!.id);
}

export async function setScan(db: Db, accountId: string, scan: boolean) {
  await db.query(sql`UPDATE mail_accounts SET scan = ${scan} WHERE id = ${accountId}`);
}

export async function disconnectAccount(
  db: Db,
  config: GoogleConfig | undefined,
  accountId: string,
  fetchImpl: typeof fetch = fetch,
) {
  const [row] = await db.query(
    sql`SELECT refresh_token FROM mail_accounts WHERE id = ${accountId}`,
  );
  if (!row) return;
  if (config) {
    try {
      const token = decryptToken(String(row.refresh_token), config.tokenKey);
      await fetchImpl(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
        method: "POST",
      });
    } catch {
      // Revoking is a courtesy: the token is deleted either way.
    }
  }
  await db.query(sql`DELETE FROM mail_accounts WHERE id = ${accountId}`);
}

/** A valid access token for the mailbox, refreshed when it has expired. */
export async function accessToken(
  db: Db,
  config: GoogleConfig,
  accountId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const [row] = await db.query(
    sql`SELECT refresh_token, access_token, access_expires_at FROM mail_accounts WHERE id = ${accountId}`,
  );
  if (!row) throw new GoogleError("This mailbox is no longer connected.");
  if (
    row.access_token &&
    row.access_expires_at &&
    new Date(row.access_expires_at as string) > new Date()
  )
    return decryptToken(String(row.access_token), config.tokenKey);
  try {
    const data = await tokenRequest(
      {
        client_id: config.clientId,
        client_secret: config.clientSecret,
        refresh_token: decryptToken(String(row.refresh_token), config.tokenKey),
        grant_type: "refresh_token",
      },
      fetchImpl,
    );
    const expires = new Date(Date.now() + (data.expires_in - 60) * 1000).toISOString();
    await db.query(sql`
      UPDATE mail_accounts SET access_token = ${encryptToken(data.access_token, config.tokenKey)},
        access_expires_at = ${expires}, last_error = '',
        scopes = CASE WHEN ${data.scope ?? ""} = '' THEN scopes ELSE ${data.scope ?? ""} END
      WHERE id = ${accountId}`);
    return data.access_token;
  } catch (error) {
    const message =
      error instanceof GoogleError && error.status === 400
        ? "Google sign-in has expired or was revoked. Connect the mailbox again."
        : error instanceof Error
          ? error.message
          : String(error);
    await db.query(
      sql`UPDATE mail_accounts SET last_error = ${message.slice(0, 300)} WHERE id = ${accountId}`,
    );
    throw new GoogleError(message);
  }
}

/** Sends through a connected Gmail mailbox, shown as from that mailbox. */
export function createGmailMailer(
  db: Db,
  config: GoogleConfig,
  account: Pick<MailAccount, "id" | "email">,
  fetchImpl: typeof fetch = fetch,
): Mailer {
  return {
    provider: "gmail",
    async send(message) {
      const token = await accessToken(db, config, account.id, fetchImpl);
      return gmailSend(token, message, fetchImpl);
    },
  };
}
