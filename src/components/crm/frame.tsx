import { after, connection } from "next/server";
import type { ReactNode } from "react";
import { getDb } from "@/lib/admin/db";
import { currentUser } from "@/lib/admin/session";
import { roles } from "@/lib/admin/users";
import { crmReader } from "@/lib/crm/catalog";
import { emailCounts } from "@/lib/crm/emails";
import { stageCounts } from "@/lib/crm/enquiries";
import { googleConfig, sharedAccount } from "@/lib/crm/google";
import { syncDue } from "@/lib/crm/mail-sync";
import { CrmChrome } from "./chrome";
import { claudeConfigured } from "@/lib/crm/claude";
import { readPendingEmails } from "@/lib/crm/claude-capture";
import { getSettings } from "@/lib/crm/settings";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

function syncedLabel(date: Date | undefined) {
  if (!date) return "not synced yet";
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return "synced just now";
  if (minutes < 60) return `synced ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `synced ${hours} h ago` : `synced ${Math.round(hours / 24)} days ago`;
}

/**
 * Signed-in pages get the CRM frame; sign-in, set-up and password pages get a plain page.
 * The pages themselves still check who is signed in. Opening any page also brings in new mail
 * (at most every two minutes per mailbox), after the page has been sent.
 */
export async function CrmFrame({ children }: { children: ReactNode }) {
  await connection();
  const user = await currentUser();
  if (!user || user.mustChangePassword)
    return (
      <div className="min-h-dvh bg-crm-page">
        <main id="crm-main" className="mx-auto w-full max-w-2xl px-4 py-10">
          {children}
        </main>
      </div>
    );
  const db = await getDb();
  const google = googleConfig();
  const [counts, mail, account] = await Promise.all([
    stageCounts(db),
    emailCounts(db),
    google ? sharedAccount(db) : Promise.resolve(undefined),
  ]);
  if (google || claudeConfigured())
    after(async () => {
      try {
        if (google) await syncDue(db, crmReader());
        await readPendingEmails(db, await getSettings(db), { budgetMs: 15_000, limit: 3 });
      } catch (error) {
        console.error("[crm] mailbox sync failed", error);
      }
    });
  return (
    <CrmChrome
      user={{
        name: user.name,
        initials: initialsOf(user.name),
        roleLabel: roles.find((r) => r.id === user.role)?.label ?? user.role,
      }}
      newCount={counts.byStage.registered}
      potentialCount={mail.potential}
      followUpsDue={counts.followUpsDue}
      mailbox={
        account
          ? {
              email: account.email,
              syncedLabel: syncedLabel(account.lastSyncedAt),
              error: Boolean(account.lastError),
            }
          : undefined
      }
    >
      {children}
    </CrmChrome>
  );
}
