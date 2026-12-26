import { NextResponse } from "next/server";
import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import { crmReader } from "@/lib/crm/catalog";
import { importDue } from "@/lib/crm/mail-import";
import { getSettings } from "@/lib/crm/settings";

/** A step can read Gmail for about 20 seconds; allow for the slowest Gmail answers. */
export const maxDuration = 60;

/**
 * One step of the older-mail import for every mailbox importing, called again and again by the
 * progress bar on Settings while it is open. Returns where each import has got to.
 */
export async function POST() {
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  const db = await getDb();
  const results = await importDue(db, {
    reader: crmReader(),
    settings: await getSettings(db),
    budgetMs: 20_000,
  });
  return NextResponse.json({ results });
}
