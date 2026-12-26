import { sql, type Db } from "@/lib/admin/db";
import { todayIso } from "./dates";
import { ownAddresses } from "./emails";
import { accessToken, gmailList, googleConfig, listAccounts, type MailAccount } from "./google";
import { importDue, ingestGmailMessage } from "./mail-import";
import { crmMailer, replySubject, sendCrmEmail } from "./outbox";
import type { Reader } from "./reader";
import { fillTemplate, getSettings, type CrmSettings } from "./settings";
import { chaseSupplier } from "./sourcing";

/**
 * Brings new mail into the CRM from the connected mailboxes that are switched on for scanning
 * (the shared contact@ mailbox, and team members who opted in). Inbox only; promotions and social
 * tabs are skipped. Older mail from a chosen date (sent mail optional) comes in through
 * mail-import.ts. Runs at most every two minutes per mailbox:
 * when someone opens the CRM, from "Sync now", or from the cron route.
 */

export interface SyncResult {
  account: string;
  fetched: number;
  stored: number;
  error?: string;
}

const FIRST_SYNC_DAYS = 7;

export async function syncAccount(
  db: Db,
  account: MailAccount,
  previousSync: Date | undefined,
  options: { reader: Reader; settings: CrmSettings; fetchImpl?: typeof fetch; max?: number },
): Promise<SyncResult> {
  const config = googleConfig();
  if (!config)
    return { account: account.email, fetched: 0, stored: 0, error: "Google is not set up." };
  try {
    const token = await accessToken(db, config, account.id, options.fetchImpl);
    const since = previousSync
      ? new Date(previousSync.getTime() - 15 * 60_000)
      : new Date(Date.now() - FIRST_SYNC_DAYS * 86_400_000);
    const list = await gmailList(
      token,
      `in:inbox after:${Math.floor(since.getTime() / 1000)} -category:promotions -category:social`,
      options.max ?? 50,
      options.fetchImpl,
    );
    const known = new Set(
      list.length
        ? (
            await db.query(sql`
              SELECT external_id FROM emails WHERE account_id = ${account.id}
                AND external_id = ANY (${list.map((m) => m.id)}::text[])`)
          ).map((r) => String(r.external_id))
        : [],
    );
    const own = await ownAddresses(db);
    let stored = 0;
    // Oldest first, so a reply is stored after the message it answers.
    for (const item of [...list].reverse()) {
      if (known.has(item.id)) continue;
      const added = await ingestGmailMessage(db, token, account, item, {
        reader: options.reader,
        settings: options.settings,
        own,
        actor: "Mailbox sync",
        fetchImpl: options.fetchImpl,
      });
      if (added) stored++;
    }
    await db.query(sql`UPDATE mail_accounts SET last_error = '' WHERE id = ${account.id}`);
    return { account: account.email, fetched: list.length, stored };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await db.query(
      sql`UPDATE mail_accounts SET last_error = ${message.slice(0, 300)} WHERE id = ${account.id}`,
    );
    return { account: account.email, fetched: 0, stored: 0, error: message };
  }
}

/**
 * Syncs every scanned mailbox not synced in the last `minutes` (all of them with force). A mailbox
 * is claimed first, so two requests at once do not fetch the same mail twice.
 */
export async function syncDue(
  db: Db,
  reader: Reader,
  options: {
    force?: boolean;
    minutes?: number;
    fetchImpl?: typeof fetch;
    skipImport?: boolean;
  } = {},
): Promise<SyncResult[]> {
  if (!googleConfig()) return [];
  const accounts = (await listAccounts(db)).filter((a) => a.scan);
  const settings = await getSettings(db);
  const results: SyncResult[] = [];
  for (const account of accounts) {
    const minutes = options.force ? 0 : (options.minutes ?? 2);
    const [claimed] = await db.query(sql`
      UPDATE mail_accounts SET last_synced_at = now()
      WHERE id = ${account.id}
        AND (last_synced_at IS NULL OR last_synced_at < now() - make_interval(mins => ${minutes}) OR ${minutes} = 0)
      RETURNING id`);
    if (!claimed) continue;
    results.push(
      await syncAccount(db, account, account.lastSyncedAt, {
        reader,
        settings,
        fetchImpl: options.fetchImpl,
      }),
    );
  }
  if (settings.autoReminder) await sendDueReminders(db, settings);
  // Older mail being brought in from a chosen date: a short step in the background too, so the
  // import carries on when nobody has Settings open.
  if (!options.skipImport)
    await importDue(db, {
      reader,
      settings,
      fetchImpl: options.fetchImpl,
      budgetMs: 8_000,
      background: true,
    });
  return results;
}

/**
 * With "Send the reminder email automatically" on: one polite reminder per due supplier follow-up,
 * sent as a reply to the request, then counted like "I chased them" (so "No reply" still applies).
 */
export async function sendDueReminders(db: Db, settings: CrmSettings, now = new Date()) {
  const due = await db.query(sql`
    SELECT es.enquiry_id, es.supplier_id, es.emails, e.reference, s.name AS supplier_name,
      s.contact_name, m.message_id, m.thread_key, m.account_id, m.subject,
      (SELECT string_agg(p.name, ', ' ORDER BY p.position) FROM enquiry_quotes q JOIN enquiry_products p ON p.id = q.product_id
        WHERE q.enquiry_id = es.enquiry_id AND q.supplier_id = es.supplier_id AND q.status = 'asked') AS products
    FROM enquiry_suppliers es
    JOIN enquiries e ON e.id = es.enquiry_id
    JOIN suppliers s ON s.id = es.supplier_id
    LEFT JOIN emails m ON m.id = es.email_id
    WHERE es.status = 'asked' AND es.follow_up_on <= ${todayIso(now)}
      AND (es.reminded_at IS NULL OR es.reminded_at::date < es.follow_up_on)
      AND e.status IN ('registered', 'sourcing', 'quotes_in', 'quoted')
    LIMIT 20`);
  if (due.length === 0) return 0;
  const mailer = await crmMailer(db);
  let sent = 0;
  for (const row of due) {
    const emails = (row.emails as string[] | null) ?? [];
    if (emails.length === 0) continue;
    const enquiryId = String(row.enquiry_id);
    const supplierId = String(row.supplier_id);
    const text = fillTemplate(settings.reminderTemplate, {
      supplier: String(row.contact_name || row.supplier_name || "Sir/Madam"),
      reference: String(row.reference),
      products: String(row.products || "the products in our request"),
      sender: "Team Exinovia",
    });
    const result = await sendCrmEmail(
      db,
      {
        to: emails,
        subject: replySubject(String(row.subject || `RFQ ${row.reference}`)),
        text,
        replyTo: row.message_id
          ? {
              messageId: String(row.message_id),
              threadKey: String(row.thread_key ?? ""),
              accountId: row.account_id ? String(row.account_id) : undefined,
              origin: "crm",
            }
          : undefined,
        category: "supplier",
        enquiryId,
        supplierId,
        actor: "Automatic reminder",
      },
      mailer,
    );
    await db.query(sql`
      UPDATE enquiry_suppliers SET reminded_at = now() WHERE enquiry_id = ${enquiryId} AND supplier_id = ${supplierId}`);
    if (result.ok) {
      await chaseSupplier(db, enquiryId, supplierId, "Automatic reminder", now);
      sent++;
    }
  }
  return sent;
}
