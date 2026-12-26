import { sql, type Db } from "@/lib/admin/db";
import { todayIso } from "./dates";
import { ingestMessage, ownAddresses } from "./emails";
import { accessToken, gmailListPage, gmailRaw, googleConfig, type MailAccount } from "./google";
import { parseEml } from "./mail/parse";
import { priceListFrom } from "./price-list";
import type { Reader } from "./reader";
import type { CrmSettings } from "./settings";

/**
 * Bringing in older mail from a date the user picks (when connecting, reconnecting, or later from
 * the mailbox's card). Gmail can hold thousands of messages, more than one request can read, so
 * the import runs in steps that each stop after a time budget and carry on where they left off:
 *
 * 1. listing: page through Gmail's search for every message id from the date up to the moment the
 *    import started (newer mail is the regular sync's job) and queue them.
 * 2. importing: read the queue oldest first, so a reply is stored after the email it answers and
 *    links to it, and run each message through the same capture as new mail.
 *
 * Steps run from the Settings page while it is open (with a progress bar), and in the background
 * with the regular sync. Only one step runs per mailbox at a time.
 */

/** The earliest date that can be chosen. Gmail started in 2004. */
export const IMPORT_EARLIEST = "2004-01-01";

/** Midnight at the start of a date, India time, as Gmail's search wants it (seconds). */
export function importStartSeconds(from: string): number {
  return Math.floor(new Date(`${from}T00:00:00+05:30`).getTime() / 1000);
}

/** A valid import date: a real calendar date from 2004 up to today. */
export function validImportDate(value: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  return value >= IMPORT_EARLIEST && value <= todayIso(now);
}

export function importQuery(from: string, until: Date, includeSent: boolean): string {
  const where = includeSent ? "{in:inbox in:sent}" : "in:inbox";
  return [
    where,
    `after:${importStartSeconds(from)}`,
    `before:${Math.ceil(until.getTime() / 1000)}`,
    "-category:promotions",
    "-category:social",
    "-in:spam",
    "-in:trash",
    "-in:drafts",
  ].join(" ");
}

/** Starts (or restarts) the import for a mailbox. Mail already in the CRM is skipped. */
export async function startImport(
  db: Db,
  accountId: string,
  from: string,
  includeSent: boolean,
): Promise<void> {
  await db.batch([
    sql`DELETE FROM mail_import_queue WHERE account_id = ${accountId}`,
    sql`UPDATE mail_accounts SET import_from = ${from}, import_until = now(), import_sent = ${includeSent},
        import_page = NULL, import_state = 'listing', import_total = 0, import_done = 0,
        import_stored = 0, import_skipped = 0, import_lock = NULL, import_error = '',
        import_finished_at = NULL, import_step_at = NULL
      WHERE id = ${accountId}`,
  ]);
}

export async function stopImport(db: Db, accountId: string): Promise<void> {
  await db.batch([
    sql`DELETE FROM mail_import_queue WHERE account_id = ${accountId}`,
    sql`UPDATE mail_accounts SET import_state = 'stopped', import_page = NULL, import_lock = NULL,
        import_finished_at = now()
      WHERE id = ${accountId} AND import_state IN ('listing', 'importing')`,
  ]);
}

export interface ImportStepResult {
  accountId: string;
  state: string;
  total: number;
  done: number;
  stored: number;
  skipped: number;
  error?: string;
}

/** Brings one Gmail message into the CRM. Shared by the regular sync and the import. */
export async function ingestGmailMessage(
  db: Db,
  token: string,
  account: Pick<MailAccount, "id" | "email">,
  item: { id: string; threadId: string },
  options: {
    reader: Reader;
    settings: CrmSettings;
    own: Set<string>;
    actor: string;
    fetchImpl?: typeof fetch;
  },
): Promise<boolean> {
  const raw = await gmailRaw(token, item.id, options.fetchImpl);
  const message = await parseEml(raw.bytes);
  const result = await ingestMessage(db, message, {
    origin: "gmail",
    accountId: account.id,
    mailbox: account.email,
    externalId: item.id,
    threadKey: item.threadId,
    actor: options.actor,
    settings: options.settings,
    reader: options.reader,
    own: options.own,
    priceList: priceListFrom(message.attachments),
  });
  if (!result.duplicate && result.id) {
    // Keep Gmail's read and starred state, so Mark unread and Flag start in step with Gmail.
    const labels = raw.labelIds ?? [];
    await db.query(sql`
      UPDATE emails SET unread = ${labels.includes("UNREAD")}, flagged = ${labels.includes("STARRED")}
      WHERE id = ${result.id}`);
  }
  return !result.duplicate;
}

const LIST_PAGE = 500;
const READ_BATCH = 10;
/** A step stops after this long, leaving headroom under the hosting time limit. */
const DEFAULT_BUDGET_MS = 25_000;
/**
 * A message whose reading has started this many times without finishing is skipped. A step the
 * host stops part way (a very large message, or one that cannot be read) never reports back, so
 * the count is raised before reading, not after.
 */
export const IMPORT_MAX_ATTEMPTS = 3;

/** Gmail or the network having a bad moment: worth trying again, not a fault of the message. */
const passing = (error: unknown) =>
  error instanceof Error &&
  (error.name === "TimeoutError" ||
    error.name === "AbortError" ||
    /responded (401|403|429|5\d\d)/.test(error.message));

/**
 * Runs one step of a mailbox's import: lists or reads messages until the time budget is spent.
 * Progress is saved after every page and every message, so a step stopped by the host part way
 * loses almost nothing. Returns undefined when there is nothing to do or another step holds the
 * mailbox.
 */
export async function importStep(
  db: Db,
  accountId: string,
  options: {
    reader: Reader;
    settings: CrmSettings;
    fetchImpl?: typeof fetch;
    budgetMs?: number;
  },
): Promise<ImportStepResult | undefined> {
  const config = googleConfig();
  if (!config) return undefined;
  // The lock outlasts the longest step (60 seconds on the host), and no more: a step stopped part
  // way holds the mailbox only briefly.
  const [row] = await db.query(sql`
    UPDATE mail_accounts SET import_lock = now() + interval '75 seconds'
    WHERE id = ${accountId} AND import_state IN ('listing', 'importing')
      AND (import_lock IS NULL OR import_lock < now())
    RETURNING id, email, import_state, import_from, import_until, import_sent, import_page,
      import_total, import_done, import_stored, import_skipped`);
  if (!row) return undefined;

  const deadline = Date.now() + (options.budgetMs ?? DEFAULT_BUDGET_MS);
  const account = { id: String(row.id), email: String(row.email) };
  let state = String(row.import_state);
  let page = row.import_page ? String(row.import_page) : undefined;
  let total = Number(row.import_total ?? 0);
  let done = Number(row.import_done ?? 0);
  let stored = Number(row.import_stored ?? 0);
  let skipped = Number(row.import_skipped ?? 0);
  const progress = (finish: boolean, error = "") =>
    db.query(sql`
      UPDATE mail_accounts SET import_state = ${state}, import_page = ${page ?? null},
        import_total = ${total}, import_done = ${done}, import_stored = ${stored},
        import_skipped = ${skipped}, import_error = ${error.slice(0, 300)}, import_step_at = now(),
        import_lock = CASE WHEN ${finish} THEN NULL ELSE import_lock END,
        import_finished_at = CASE WHEN ${state} = 'done' THEN now() ELSE import_finished_at END
      WHERE id = ${account.id}`);
  const result = (error?: string): ImportStepResult => ({
    accountId: account.id,
    state,
    total,
    done,
    stored,
    skipped,
    ...(error ? { error } : {}),
  });

  try {
    const token = await accessToken(db, config, account.id, options.fetchImpl);
    const query = importQuery(
      String(row.import_from),
      new Date(row.import_until as string),
      row.import_sent !== false,
    );
    const own = await ownAddresses(db);

    // At least one unit of work per step, then more while the budget lasts.
    reading: do {
      if (state === "listing") {
        const list = await gmailListPage(token, query, {
          max: LIST_PAGE,
          pageToken: page,
          fetchImpl: options.fetchImpl,
        });
        if (list.messages.length) {
          const start = total;
          await db.batch(
            list.messages.map(
              (m, i) => sql`
                INSERT INTO mail_import_queue (account_id, seq, external_id, thread_id)
                VALUES (${account.id}, ${start + i}, ${m.id}, ${m.threadId ?? ""})
                ON CONFLICT DO NOTHING`,
            ),
          );
          total += list.messages.length;
        }
        page = list.nextPageToken;
        if (!page) state = "importing";
        await progress(false);
        continue;
      }

      // Reading: the oldest queued messages first.
      const batch = await db.query(sql`
        SELECT q.external_id, q.thread_id, q.attempts,
          EXISTS (SELECT 1 FROM emails m WHERE m.account_id = q.account_id AND m.external_id = q.external_id) AS known
        FROM mail_import_queue q WHERE q.account_id = ${account.id}
        ORDER BY q.seq DESC LIMIT ${READ_BATCH}`);
      if (batch.length === 0) {
        state = "done";
        break;
      }
      for (const item of batch) {
        const id = String(item.external_id);
        if (item.known !== true) {
          if (Number(item.attempts ?? 0) >= IMPORT_MAX_ATTEMPTS) {
            skipped++;
            console.warn(
              `[crm] mailbox import skipped message ${id} after ${IMPORT_MAX_ATTEMPTS} tries`,
            );
          } else {
            await db.query(sql`
              UPDATE mail_import_queue SET attempts = attempts + 1
              WHERE account_id = ${account.id} AND external_id = ${id}`);
            try {
              const added = await ingestGmailMessage(
                db,
                token,
                account,
                { id, threadId: String(item.thread_id ?? "") },
                { ...options, own, actor: "Mailbox import" },
              );
              if (added) stored++;
            } catch (error) {
              if (error instanceof Error && /responded 404/.test(error.message)) {
                // Deleted from Gmail since it was listed: nothing to bring in.
              } else if (passing(error)) {
                // Not the message's fault: give the try back and carry on in the next step.
                await db.query(sql`
                  UPDATE mail_import_queue SET attempts = greatest(attempts - 1, 0)
                  WHERE account_id = ${account.id} AND external_id = ${id}`);
                throw error;
              } else if (Number(item.attempts ?? 0) + 1 >= IMPORT_MAX_ATTEMPTS) {
                skipped++;
                console.warn(`[crm] mailbox import skipped message ${id}:`, error);
              } else {
                throw error;
              }
            }
          }
        }
        await db.query(
          sql`DELETE FROM mail_import_queue WHERE account_id = ${account.id} AND external_id = ${id}`,
        );
        done++;
        await progress(false);
        if (Date.now() >= deadline) break reading;
      }
    } while (Date.now() < deadline);
    await progress(true);
    return result();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await progress(true, message);
    return result(message);
  }
}

/**
 * Runs a step for every mailbox with an import in progress. A background step (with the regular
 * sync) leaves a mailbox alone while an open Settings page is moving its import along.
 */
export async function importDue(
  db: Db,
  options: {
    reader: Reader;
    settings: CrmSettings;
    fetchImpl?: typeof fetch;
    budgetMs?: number;
    background?: boolean;
  },
  accountIds?: string[],
): Promise<ImportStepResult[]> {
  if (!googleConfig()) return [];
  const rows = await db.query(sql`
    SELECT id FROM mail_accounts WHERE import_state IN ('listing', 'importing')
      AND (NOT ${options.background === true} OR import_step_at IS NULL
        OR import_step_at < now() - interval '45 seconds')
    ORDER BY id`);
  const ids = rows.map((r) => String(r.id)).filter((id) => !accountIds || accountIds.includes(id));
  const results: ImportStepResult[] = [];
  // Share the time budget, so several mailboxes importing at once still fit in one request.
  const budgetMs = Math.max(
    5_000,
    Math.floor((options.budgetMs ?? DEFAULT_BUDGET_MS) / Math.max(1, ids.length)),
  );
  for (const id of ids) {
    const result = await importStep(db, id, { ...options, budgetMs });
    if (result) results.push(result);
  }
  return results;
}
