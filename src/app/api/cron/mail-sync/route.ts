import { timingSafeEqual } from "node:crypto";
import { getDb } from "@/lib/admin/db";
import { crmReader } from "@/lib/crm/catalog";
import { syncDue } from "@/lib/crm/mail-sync";

/**
 * Brings in new mail without anyone having the CRM open: call with
 * "Authorization: Bearer <CRON_SECRET>" (Vercel Cron sends this header itself). Without
 * CRON_SECRET set, the route is off.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (
    !secret ||
    given.length !== secret.length ||
    !timingSafeEqual(Buffer.from(given), Buffer.from(secret))
  )
    return new Response("Not found", { status: 404 });
  const results = await syncDue(await getDb(), crmReader(), { minutes: 1 });
  return Response.json({
    ok: true,
    mailboxes: results.map((r) => ({ stored: r.stored, error: r.error ? true : false })),
  });
}
