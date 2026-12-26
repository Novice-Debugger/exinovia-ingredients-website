"use server";

import { refresh } from "next/cache";
import type { FormState } from "@/components/admin/action-form";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { clean, GSTIN_PATTERN } from "@/lib/admin/supplier-values";
import { crmReader } from "@/lib/crm/catalog";
import { allClaudeFieldIds, claudeConfigured, claudeModels } from "@/lib/crm/claude";
import { readEmailNow } from "@/lib/crm/claude-capture";
import { getEmail, listEmails } from "@/lib/crm/emails";
import { validId } from "@/lib/crm/enquiries";
import { disconnectAccount, googleConfig, listAccounts, setScan } from "@/lib/crm/google";
import { startImport, stopImport, validImportDate } from "@/lib/crm/mail-import";
import { syncDue } from "@/lib/crm/mail-sync";
import {
  getSettings,
  defaultCompany,
  flagSettings,
  saveSettings,
  settingLimits,
  textSettings,
  type CompanyDetails,
  type CrmSettings,
  type FlagSetting,
  type NumberSetting,
  type TextSetting,
} from "@/lib/crm/settings";

const labels: Record<NumberSetting, string> = {
  supplierFollowUpDays: "Supplier follow-up",
  buyerFollowUpDays: "Buyer follow-up",
  noReplyAfter: "No reply after",
  recentPriceDays: "Recent prices",
  quoteValidDays: "Quotation valid for",
  defaultGstPct: "GST",
  defaultMarginPct: "Margin",
};

const fail = (message: string): FormState => ({ ok: false, message });

/**
 * Saves one settings card. The form lists the keys it holds in "keys"; switches missing from the
 * submission were unticked. Owners only.
 */
export async function saveSettingsAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "owner") return fail("Only an owner can change the settings.");
  const keys = String(data.get("keys") ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const changes: Partial<CrmSettings> = {};
  for (const key of keys) {
    if (key in settingLimits) {
      const k = key as NumberSetting;
      const raw = String(data.get(k) ?? "").trim();
      const value = Number(raw);
      const [min, max] = settingLimits[k];
      if (!raw || !Number.isInteger(value) || value < min || value > max)
        return fail(`${labels[k]}: enter a whole number from ${min} to ${max}.`);
      changes[k] = value;
    } else if ((flagSettings as string[]).includes(key)) {
      changes[key as FlagSetting] = data.get(key) === "yes";
    } else if ((textSettings as string[]).includes(key)) {
      const value = String(data.get(key) ?? "")
        .replace(/\r\n?/g, "\n")
        .trim();
      if (!value) return fail("A template cannot be empty.");
      if (value.length > 3000) return fail("Keep each template under 3,000 characters.");
      changes[key as TextSetting] = value;
    } else if (key === "claudeModel") {
      const model = claudeModels.find((m) => m.id === data.get("claudeModel"))?.id;
      if (!model) return fail("Choose a Claude model.");
      changes.claudeModel = model;
    } else if (key === "claudeFields") {
      const ticked = new Set(data.getAll("claudeFields").map(String));
      changes.claudeFields = allClaudeFieldIds.filter((f) => ticked.has(f));
    } else if (key === "company") {
      const company = {} as CompanyDetails;
      for (const field of Object.keys(defaultCompany) as (keyof CompanyDetails)[]) {
        const raw =
          field === "address" || field === "bankDetails"
            ? String(data.get(`company.${field}`) ?? "")
                .replace(/\r\n?/g, "\n")
                .trim()
                .slice(0, 600)
            : clean(data.get(`company.${field}`)).slice(0, 200);
        company[field] = raw;
      }
      if (!company.name) return fail("Enter the company name.");
      company.gstin = company.gstin.toUpperCase();
      if (company.gstin && !GSTIN_PATTERN.test(company.gstin))
        return fail("Check the GSTIN: 15 characters, e.g. 24ABCDE1234F1Z5.");
      changes.company = company;
    }
  }
  await saveSettings(await getDb(), changes, user.name);
  refresh();
  return { ok: true, message: "Settings saved." };
}

/** Scanning on or off for a mailbox: your own, or any mailbox for an owner. */
export async function setScanAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(data.get("accountId") ?? "");
  const db = await getDb();
  const account = (await listAccounts(db)).find((a) => a.id === id);
  if (!validId(id) || !account) return fail("This mailbox is no longer connected.");
  if (account.userId !== user.id && user.role !== "owner")
    return fail("You can only change your own mailbox.");
  const on = data.get("on") === "yes";
  await setScan(db, id, on);
  refresh();
  return { ok: true, message: on ? "Scanning switched on." : "Scanning switched off." };
}

export async function disconnectAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(data.get("accountId") ?? "");
  const db = await getDb();
  const account = (await listAccounts(db)).find((a) => a.id === id);
  if (!validId(id) || !account) return fail("This mailbox is no longer connected.");
  if (account.userId !== user.id && user.role !== "owner")
    return fail("You can only disconnect your own mailbox.");
  await disconnectAccount(db, googleConfig(), id);
  refresh();
  return { ok: true, message: `${account.email} disconnected. Emails already captured stay.` };
}

export async function syncNowAction(): Promise<FormState> {
  await requireUser();
  if (!googleConfig()) return fail("Google is not set up yet.");
  const results = await syncDue(await getDb(), crmReader(), { force: true });
  refresh();
  if (results.length === 0) return fail("No mailbox is switched on for scanning.");
  const problem = results.find((r) => r.error);
  if (problem) return fail(`${problem.account}: ${problem.error}`);
  const stored = results.reduce((n, r) => n + r.stored, 0);
  return { ok: true, message: stored ? `${stored} new emails brought in.` : "No new emails." };
}

/** Brings in older mail from a chosen date for a connected mailbox (yours, or any for an owner). */
export async function startImportAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(data.get("accountId") ?? "");
  const from = String(data.get("from") ?? "");
  const db = await getDb();
  const account = (await listAccounts(db)).find((a) => a.id === id);
  if (!validId(id) || !account) return fail("This mailbox is no longer connected.");
  if (account.userId !== user.id && user.role !== "owner")
    return fail("You can only change your own mailbox.");
  if (!validImportDate(from)) return fail("Choose a date from 1 January 2004 up to today.");
  await startImport(db, id, from, data.get("sent") === "yes");
  refresh();
  return { ok: true, message: "Bringing in email. You can keep working; it carries on by itself." };
}

export async function stopImportAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = String(data.get("accountId") ?? "");
  const db = await getDb();
  const account = (await listAccounts(db)).find((a) => a.id === id);
  if (!validId(id) || !account) return fail("This mailbox is no longer connected.");
  if (account.userId !== user.id && user.role !== "owner")
    return fail("You can only change your own mailbox.");
  await stopImport(db, id);
  refresh();
  return { ok: true, message: "Import stopped. Emails already brought in stay." };
}

/** Test with an email: Claude reads the newest email in Potential new, as it would on arrival. */
export async function testClaudeAction(): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "owner") return fail("Only an owner can test Claude capture.");
  if (!claudeConfigured())
    return fail(
      "Add ANTHROPIC_API_KEY to the server settings first (Vercel → Environment Variables).",
    );
  const db = await getDb();
  const { rows } = await listEmails(db, { tab: "potential", limit: 1 });
  const email = rows[0] ? await getEmail(db, rows[0].id) : undefined;
  if (!email) return fail("There is no email in Potential new to test with.");
  const result = await readEmailNow(db, email, await getSettings(db));
  if (!result.ok || !result.reading) return fail(result.error ?? "Claude could not read it.");
  const r = result.reading;
  refresh();
  return {
    ok: true,
    message: `Claude read “${email.subject.slice(0, 60) || "(no subject)"}”: ${r.summary}`,
  };
}
