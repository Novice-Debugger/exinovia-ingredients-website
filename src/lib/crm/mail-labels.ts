import type { Db } from "@/lib/admin/db";
import { setEmailState, type CrmEmail } from "./emails";
import { accessToken, gmailModify, googleConfig, listAccounts } from "./google";

/**
 * Flag and Mark unread: the CRM keeps its own state, and when the email came from a connected
 * Gmail mailbox that granted the gmail.modify permission, the same change is made in Gmail
 * (STARRED for Flag, UNREAD for unread). Returns where the change was made.
 */
export async function changeEmailState(
  db: Db,
  email: Pick<CrmEmail, "id" | "origin" | "accountId" | "externalId">,
  change: { flagged?: boolean; unread?: boolean },
  fetchImpl: typeof fetch = fetch,
): Promise<{ gmail: "updated" | "not-allowed" | "not-gmail" | "failed"; error?: string }> {
  await setEmailState(db, email.id, change);
  if (email.origin !== "gmail" || !email.accountId || !email.externalId)
    return { gmail: "not-gmail" };
  const config = googleConfig();
  const account = (await listAccounts(db)).find((a) => a.id === email.accountId);
  if (!config || !account) return { gmail: "not-gmail" };
  if (!account.canModify) return { gmail: "not-allowed" };
  const add: string[] = [];
  const remove: string[] = [];
  if (change.flagged !== undefined) (change.flagged ? add : remove).push("STARRED");
  if (change.unread !== undefined) (change.unread ? add : remove).push("UNREAD");
  try {
    const token = await accessToken(db, config, account.id, fetchImpl);
    await gmailModify(token, email.externalId, { add, remove }, fetchImpl);
    return { gmail: "updated" };
  } catch (error) {
    return { gmail: "failed", error: error instanceof Error ? error.message : String(error) };
  }
}
