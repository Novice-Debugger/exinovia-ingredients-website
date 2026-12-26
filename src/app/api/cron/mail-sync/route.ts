import { timingSafeEqual } from "node:crypto";
import { getDb } from "@/lib/admin/db";
import { crmReader } from "@/lib/crm/catalog";
import { readPendingEmails } from "@/lib/crm/claude-capture";
import { syncDue } from "@/lib/crm/mail-sync";
import { getSettings } from "@/lib/crm/settings";

/**
 * Brings in new mail without anyone having the CRM open: call with
 * "Authorization: Bearer <CRON_SECRET>" (Vercel Cron sends this header itself). Without
 * CRON_SECRET set, the route is off.
 */
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (
    !secret ||
    given.length !== secret.length ||
    !timingSafeEqual(Buffer.from(given), Buffer.from(secret))
  )
    return new Response("Not found", { status: 404 });
  const db = await getDb();
  const results = await syncDue(db, crmReader(), { minutes: 1 });
  const read = await readPendingEmails(db, await getSettings(db), { budgetMs: 25_000, limit: 8 });
  return Response.json({
    ok: true,
    read,
    mailboxes: results.map((r) => ({ stored: r.stored, error: r.error ? true : false })),
  });
}
