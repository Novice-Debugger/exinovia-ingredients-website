import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { ActionButton, CrmForm } from "@/components/crm/crm-form";
import { btn, Card, CardHeader, Chip, field, PageHeader } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { addDays, dateTime, shortDate, todayIso } from "@/lib/crm/dates";
import { googleConfig, listAccounts, sharedMailboxAddress } from "@/lib/crm/google";
import {
  getSettings,
  settingLimits,
  type CrmSettings,
  type FlagSetting,
  type NumberSetting,
  type TextSetting,
} from "@/lib/crm/settings";
import { cn } from "@/lib/utils";
import {
  disconnectAction,
  saveSettingsAction,
  setScanAction,
  syncNowAction,
  testClaudeAction,
} from "./actions";
import { claudeConfigured, claudeFields, claudeModels } from "@/lib/crm/claude";
import { ConnectForm, MailboxImport } from "./mail-import";

/** What happened on the way back from Google (the callback adds ?google=…). */
const googleResults: Record<string, { ok: boolean; text: string }> = {
  connected: { ok: true, text: "Mailbox connected. New mail will arrive by itself." },
  "connected-import": {
    ok: true,
    text: "Mailbox connected. Email from the date you chose is being brought in now.",
  },
  cancelled: { ok: false, text: "Google sign-in was cancelled. Nothing was connected." },
  expired: {
    ok: false,
    text: "The sign-in took too long or was opened in another tab. Try again.",
  },
  "wrong-domain": {
    ok: false,
    text: "Only @exinovia.com accounts can be connected. Choose your company account in Google.",
  },
  "no-offline-access": {
    ok: false,
    text: "Google did not give lasting access. Try again and allow every permission asked for.",
  },
  "not-set-up": { ok: false, text: "Google sign-in is not set up yet." },
  failed: { ok: false, text: "Google sign-in failed. Try again in a minute." },
};

export const metadata: Metadata = { title: "Settings" };

const sections = [
  ["email-connection", "Email connection"],
  ["claude", "Claude capture"],
  ["capture", "Automatic capture"],
  ["follow-ups", "Follow-up defaults"],
  ["acknowledgements", "Acknowledgements"],
  ["quotations", "Quotations"],
  ["templates", "Email templates"],
  ["company", "Company details"],
  ["team", "Team and account"],
] as const;

function NumberRow({
  name,
  label,
  hint,
  unit,
  settings,
}: {
  name: NumberSetting;
  label: string;
  hint: string;
  unit: string;
  settings: CrmSettings;
}) {
  const [min, max] = settingLimits[name];
  return (
    <div className="grid gap-1 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-4">
      <label htmlFor={name}>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className={field.hint}>{hint}</span>
      </label>
      <span className="flex items-center gap-2 text-[13px] text-crm-body">
        <input
          id={name}
          name={name}
          type="number"
          min={min}
          max={max}
          step={1}
          required
          defaultValue={settings[name]}
          className={`${field.input} w-24`}
        />
        {unit}
      </span>
    </div>
  );
}

function FlagRow({
  name,
  label,
  hint,
  settings,
}: {
  name: FlagSetting;
  label: string;
  hint: string;
  settings: CrmSettings;
}) {
  return (
    <label className="flex items-start gap-3">
      <input
        type="checkbox"
        name={name}
        value="yes"
        defaultChecked={settings[name]}
        className="mt-0.5 size-[18px] shrink-0 accent-primary"
      />
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className="block text-xs text-crm-muted">{hint}</span>
      </span>
    </label>
  );
}

function TextRow({
  name,
  label,
  hint,
  settings,
  rows = 6,
}: {
  name: TextSetting;
  label: string;
  hint: string;
  settings: CrmSettings;
  rows?: number;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-ink">{label}</span>
      <span className="mb-1.5 block text-xs text-crm-muted">{hint}</span>
      <textarea
        name={name}
        rows={rows}
        required
        maxLength={3000}
        defaultValue={settings[name]}
        className={field.textarea}
      />
    </label>
  );
}

function SettingsCard({
  id,
  title,
  description,
  keys,
  owner,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  keys: string[];
  owner: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24">
      <CardHeader id={`${id}-heading`} title={title} className="pb-1" />
      <div className="px-[18px] pb-[18px]">
        {description && <p className="mb-3 text-[13px] text-crm-muted">{description}</p>}
        <CrmForm action={saveSettingsAction} submitLabel="Save">
          <input type="hidden" name="keys" value={keys.join(",")} />
          <fieldset disabled={!owner} className="flex flex-col gap-4">
            <legend className="sr-only">{title}</legend>
            {children}
          </fieldset>
        </CrmForm>
      </div>
    </Card>
  );
}

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  const user = await requireUser();
  const googleParam = (await searchParams).google;
  const googleResult = googleResults[typeof googleParam === "string" ? googleParam : ""];
  const today = todayIso();
  const defaultFrom = addDays(today, -30);
  const db = await getDb();
  const [settings, accounts] = await Promise.all([getSettings(db), listAccounts(db)]);
  const owner = user.role === "owner";
  const google = googleConfig();
  const shared = sharedMailboxAddress();
  const mine = accounts.find((a) => a.userId === user.id);
  const c = settings.company;
  const claudeOn = claudeConfigured();

  return (
    <div className="flex flex-col gap-5 crm:flex-row crm:items-start">
      <nav
        aria-label="Settings sections"
        className="flex shrink-0 gap-1 overflow-x-auto crm:sticky crm:top-6 crm:w-[220px] crm:flex-col"
      >
        {sections.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="rounded-[9px] px-3 py-2 text-[13.5px] font-semibold whitespace-nowrap text-crm-body hover:bg-canvas hover:no-underline"
          >
            {label}
          </a>
        ))}
      </nav>

      <div className="flex max-w-3xl min-w-0 flex-1 flex-col gap-5">
        <PageHeader
          title="Settings"
          description="Email connection, capture, follow-ups, acknowledgements, quotations, templates and company details."
        />
        {!owner && (
          <p className="rounded-[10px] bg-crm-blue-soft px-3 py-2 text-[13px] text-primary">
            Only an owner can change these settings. You can connect your own mailbox below.
          </p>
        )}

        <Card
          id="email-connection"
          aria-labelledby="email-connection-heading"
          className="scroll-mt-24"
        >
          <CardHeader id="email-connection-heading" title="Email connection" className="pb-1" />
          <div className="flex flex-col gap-4 px-[18px] pb-[18px] text-[13.5px] text-crm-body">
            <p>
              Each person signs in with their own @exinovia.com Google account. Mail syncs both
              ways: emails sent from the CRM appear in Gmail&apos;s Sent folder, and replies arrive
              here by themselves. The owner connects {shared}, which the CRM sends from.
            </p>
            {googleResult && (
              <p
                role={googleResult.ok ? "status" : "alert"}
                className={cn(
                  "rounded-[10px] px-3 py-2 text-[13px] font-semibold",
                  googleResult.ok
                    ? "bg-crm-teal-soft text-teal-text"
                    : "bg-crm-red-soft text-crm-red",
                )}
              >
                {googleResult.text}
              </p>
            )}
            {!google ? (
              <div className="rounded-[10px] border border-crm-amber-edge/40 bg-crm-amber-soft p-3 text-[13px] text-crm-amber">
                <p className="font-bold">Google sign-in is not set up yet.</p>
                <p className="mt-1">
                  Until it is, requests and acknowledgements go out from the website&apos;s mail
                  service with replies to {shared}, and emails can be brought in with Capture from
                  email. To switch it on, add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and
                  MAIL_TOKEN_KEY in Vercel (steps in the hand-over notes).
                </p>
              </div>
            ) : (
              <>
                {accounts.length === 0 && (
                  <p className="text-crm-muted">No mailbox is connected yet.</p>
                )}
                <ul className="flex flex-col divide-y divide-crm-row rounded-[12px] border border-crm-line">
                  {accounts.map((a) => {
                    const canChange = owner || a.userId === user.id;
                    return (
                      <li key={a.id} className="flex flex-wrap items-center gap-3 p-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold break-all text-ink">
                            {a.email}{" "}
                            {a.shared && <Chip tone="teal">Shared · sends for the team</Chip>}
                          </p>
                          <p className="text-xs text-crm-muted">
                            {a.userName ? `${a.userName} · ` : ""}connected{" "}
                            {dateTime(a.connectedAt)}
                            {a.lastSyncedAt ? ` · synced ${dateTime(a.lastSyncedAt)}` : ""}
                          </p>
                          {a.lastError && (
                            <p role="alert" className="mt-1 text-xs font-semibold text-crm-red">
                              {a.lastError}
                            </p>
                          )}
                          {!a.canModify && canChange && (
                            <p className="mt-1.5 rounded-[8px] bg-crm-amber-soft px-2.5 py-1.5 text-xs text-crm-amber">
                              Flag and Mark unread change the CRM only.{" "}
                              <a
                                href={`/api/admin/google/connect?hint=${encodeURIComponent(a.email)}`}
                                className="font-semibold text-crm-amber underline"
                              >
                                Reconnect {a.email}
                              </a>{" "}
                              and allow the new permission to change Gmail too. Nothing else
                              changes.
                            </p>
                          )}
                          <MailboxImport
                            key={`${a.import.state}-${a.import.from ?? ""}-${a.import.total}`}
                            accountId={a.id}
                            initial={a.import}
                            canChange={canChange}
                            today={today}
                            defaultFrom={a.import.from ?? defaultFrom}
                            fromLabel={a.import.from ? shortDate(a.import.from) : undefined}
                          />
                        </div>
                        <Chip tone={a.scan ? "green" : "grey"}>
                          {a.scan ? "Inbox scanned" : "Not scanned"}
                        </Chip>
                        {canChange && (
                          <>
                            <ActionButton
                              action={setScanAction}
                              fields={{ accountId: a.id, on: a.scan ? "no" : "yes" }}
                              className={cn(btn.base, btn.outline, btn.small)}
                            >
                              {a.scan ? "Stop scanning" : "Scan inbox"}
                            </ActionButton>
                            <ActionButton
                              action={disconnectAction}
                              fields={{ accountId: a.id }}
                              className={cn(btn.base, btn.danger, btn.small)}
                            >
                              Disconnect
                            </ActionButton>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <ConnectForm
                  label={mine ? "Reconnect my Google mailbox" : "Connect my Google mailbox"}
                  today={today}
                  defaultFrom={defaultFrom}
                />
                <div className="flex flex-wrap gap-2">
                  {accounts.some((a) => a.scan) && (
                    <ActionButton
                      action={syncNowAction}
                      fields={{}}
                      pendingLabel="Syncing…"
                      className={cn(btn.base, btn.outline)}
                    >
                      Sync now
                    </ActionButton>
                  )}
                </div>
                <p className="text-xs text-crm-muted">
                  Scanned: the Inbox of {shared} (on when connected) and of team members who switch
                  theirs on. New sent mail is not scanned (an import can include it). Promotions,
                  social, newsletters, notifications and no-reply senders are skipped. Mail is
                  brought in every two minutes while the CRM is open, and with Sync now.
                </p>
              </>
            )}
          </div>
        </Card>

        <Card id="claude" aria-labelledby="claude-heading" className="scroll-mt-24">
          <div className="flex flex-wrap items-start justify-between gap-2 px-[18px] pt-[18px]">
            <div className="flex items-start gap-2.5">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-[#FCF1EA] text-[#B4541E]">
                <Sparkles aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2 id="claude-heading" className="font-display text-base font-bold text-crm-navy">
                  Claude capture
                </h2>
                <p className="text-xs text-crm-muted">
                  Claude reads new emails and attachments, sorts them and fills the CRM fields.
                </p>
              </div>
            </div>
            {claudeOn ? (
              <span className="flex items-center gap-1.5 text-xs font-bold text-crm-green">
                <span aria-hidden="true" className="size-2 rounded-full bg-crm-green" />
                Connected
              </span>
            ) : (
              <Chip tone="amber">Not set up</Chip>
            )}
          </div>
          <div className="px-[18px] pt-3 pb-[18px]">
            <CrmForm action={saveSettingsAction} submitLabel="Save">
              <input
                type="hidden"
                name="keys"
                value="claudeModel,claudeOnArrival,claudeAttachments,claudeFields"
              />
              <fieldset disabled={!owner} className="flex flex-col gap-4">
                <legend className="sr-only">Claude capture</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <span className={field.label}>Claude API key</span>
                    <p
                      className={`${field.input} flex items-center font-mono text-[13px] text-crm-muted`}
                      aria-label={claudeOn ? "API key added" : "No API key"}
                    >
                      {claudeOn ? "••••••••••••••••" : "Not added"}
                    </p>
                    <span className={field.hint}>
                      {claudeOn
                        ? "Kept on the server only. Added by the admin."
                        : "Kept on the server only: the admin adds ANTHROPIC_API_KEY in Vercel → Environment Variables. Until then the built-in rules read the emails."}
                    </span>
                  </div>
                  <label>
                    <span className={field.label}>Model</span>
                    <select
                      name="claudeModel"
                      defaultValue={settings.claudeModel}
                      className={field.input}
                    >
                      {claudeModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <FlagRow
                  name="claudeOnArrival"
                  label="Read new emails on arrival"
                  hint="Every email in the scanned mailboxes goes to Potential new, already read"
                  settings={settings}
                />
                <FlagRow
                  name="claudeAttachments"
                  label="Read attachments"
                  hint="PDF, Excel and Word price lists, specs and catalogues"
                  settings={settings}
                />
                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked
                    disabled
                    readOnly
                    className="mt-0.5 size-[18px] shrink-0 accent-primary"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-ink">Ask before adding</span>
                    <span className="block text-xs text-crm-muted">
                      Claude fills and sorts; a person accepts each one. Always on.
                    </span>
                  </span>
                </label>
                <fieldset>
                  <legend className="mb-1.5 text-sm font-semibold text-ink">
                    Fields Claude fills
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    {claudeFields.map((f) => (
                      <label
                        key={f.id}
                        className="flex items-center gap-1.5 rounded-full border border-crm-line px-2.5 py-1 text-xs font-semibold text-ink"
                      >
                        <input
                          type="checkbox"
                          name="claudeFields"
                          value={f.id}
                          defaultChecked={settings.claudeFields.includes(f.id)}
                          className="size-3.5 accent-primary"
                        />
                        {f.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <p className="text-xs text-crm-muted">
                  Email text and attachments are sent to Claude (Anthropic) to be read. Tell anyone
                  whose emails are read.
                </p>
              </fieldset>
            </CrmForm>
            {owner && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-crm-row pt-3">
                <ActionButton
                  action={testClaudeAction}
                  fields={{}}
                  pendingLabel="Reading…"
                  className={`${btn.base} ${btn.outline} ${btn.small} text-ink`}
                >
                  Test with an email
                </ActionButton>
                <span className="text-xs text-crm-muted">
                  Claude reads the newest email in Potential new.
                </span>
              </div>
            )}
          </div>
        </Card>

        <SettingsCard
          id="capture"
          title="Automatic capture"
          description="Rule-based reading: used for linking and prices, and for new emails when Claude capture is not set up."
          owner={owner}
          keys={["linkByReference", "draftEnquiries", "readPrices", "suggestSuppliers"]}
        >
          <FlagRow
            name="linkByReference"
            label="Link replies by reference"
            hint="Emails with an enquiry reference in the subject (or replies in a known thread) are attached to it."
            settings={settings}
          />
          <FlagRow
            name="draftEnquiries"
            label="List new customer emails as potential enquiries"
            hint="Products, quantities, CAS numbers and city are read out. You confirm before registering."
            settings={settings}
          />
          <FlagRow
            name="readPrices"
            label="Read prices from supplier replies"
            hint="Price, lead time and MOQ are suggested on the supplier's panel for you to confirm."
            settings={settings}
          />
          <FlagRow
            name="suggestSuppliers"
            label="Suggest new suppliers from price lists"
            hint="Unknown senders with an Excel or CSV product list are offered as new suppliers."
            settings={settings}
          />
        </SettingsCard>

        <SettingsCard
          id="follow-ups"
          title="Follow-up defaults"
          description="Filled in automatically on every enquiry, in calendar days. You can change the date on any enquiry."
          owner={owner}
          keys={[
            "supplierFollowUpDays",
            "buyerFollowUpDays",
            "noReplyAfter",
            "recentPriceDays",
            "clearFollowUpOnReply",
            "autoReminder",
          ]}
        >
          <NumberRow
            name="supplierFollowUpDays"
            label="Supplier: after the request is sent"
            hint="Cleared when the supplier replies."
            unit="days"
            settings={settings}
          />
          <NumberRow
            name="buyerFollowUpDays"
            label="Buyer: after the quote is sent"
            hint="Set when “Quote sent” is ticked or a quotation is emailed."
            unit="days"
            settings={settings}
          />
          <NumberRow
            name="noReplyAfter"
            label="Mark a supplier “No reply” after"
            hint="Counts “I chased them” and automatic reminders."
            unit="follow-ups"
            settings={settings}
          />
          <NumberRow
            name="recentPriceDays"
            label="Show recent prices from the last"
            hint="Prices from supplier lists and earlier quotes, shown before any request is sent."
            unit="days"
            settings={settings}
          />
          <FlagRow
            name="clearFollowUpOnReply"
            label="Clear a follow-up when a reply arrives"
            hint="Only a reply from that supplier or buyer, on that enquiry, clears it."
            settings={settings}
          />
          <FlagRow
            name="autoReminder"
            label="Send the reminder email automatically"
            hint="Off: the follow-up is a task for you. On: the CRM sends a polite reminder in the request's thread (template below)."
            settings={settings}
          />
        </SettingsCard>

        <SettingsCard
          id="acknowledgements"
          title="Acknowledgement on registering"
          description="Sent as a reply in the same thread, with the code in the subject: Re: … [EI-ENQ-2026-1NNNN]."
          owner={owner}
          keys={["ackOnRegister", "thankReferrerDefault", "skipWebsiteAck", "ackTemplate"]}
        >
          <FlagRow
            name="ackOnRegister"
            label="Send an acknowledgement when an email enquiry is registered"
            hint="Ticked by default on the register panel; you can edit or untick it each time."
            settings={settings}
          />
          <FlagRow
            name="thankReferrerDefault"
            label="Thank the business that forwarded a reference enquiry"
            hint="Optional note to the referrer, ticked by default."
            settings={settings}
          />
          <FlagRow
            name="skipWebsiteAck"
            label="Skip for website enquiries"
            hint="The website form already sends its own acknowledgement."
            settings={settings}
          />
          <TextRow
            name="ackTemplate"
            label="Acknowledgement to the customer"
            hint="{name} customer · {reference} enquiry code · {sender} your name"
            settings={settings}
          />
        </SettingsCard>

        <SettingsCard
          id="quotations"
          title="Quotations"
          description="Defaults for new quotations. Supplier names and costs never appear on the customer's copy."
          owner={owner}
          keys={[
            "quoteValidDays",
            "defaultGstPct",
            "defaultMarginPct",
            "quoteTerms",
            "quoteEmailTemplate",
          ]}
        >
          <NumberRow
            name="quoteValidDays"
            label="Valid for"
            hint="From the day the quotation is drafted."
            unit="days"
            settings={settings}
          />
          <NumberRow
            name="defaultGstPct"
            label="GST on each line"
            hint="Can be changed per line."
            unit="%"
            settings={settings}
          />
          <NumberRow
            name="defaultMarginPct"
            label="Suggested margin"
            hint="Added to the chosen supplier price to suggest the price to the customer."
            unit="%"
            settings={settings}
          />
          <TextRow
            name="quoteTerms"
            label="Terms"
            hint="Printed on every quotation."
            settings={settings}
          />
          <TextRow
            name="quoteEmailTemplate"
            label="Email with the quotation"
            hint="{name} · {quotation} number · {reference} · {validUntil} · {sender}"
            settings={settings}
          />
        </SettingsCard>

        <SettingsCard
          id="templates"
          title="Email templates"
          description="The request for quotation itself is built from the enquiry's products."
          owner={owner}
          keys={["reminderTemplate", "thankYouTemplate"]}
        >
          <TextRow
            name="reminderTemplate"
            label="Reminder to supplier"
            hint="Used when automatic reminders are on. {supplier} · {reference} · {products} · {sender}"
            settings={settings}
          />
          <TextRow
            name="thankYouTemplate"
            label="Thank-you to the referrer when an order is won"
            hint="Prepared as a draft for you to review, never sent automatically. {name} · {customer} · {reference} · {sender}"
            settings={settings}
          />
        </SettingsCard>

        <SettingsCard
          id="company"
          title="Company details"
          description="Printed on quotations."
          owner={owner}
          keys={["company"]}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["name", "Company name"],
                ["gstin", "GSTIN"],
                ["phone", "Phone"],
                ["email", "Email"],
                ["website", "Website"],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                <span className={field.label}>{label}</span>
                <input name={`company.${key}`} defaultValue={c[key]} className={field.input} />
              </label>
            ))}
            <label className="sm:col-span-2">
              <span className={field.label}>Address (printed on quotations only)</span>
              <textarea
                name="company.address"
                rows={3}
                defaultValue={c.address}
                className={field.textarea}
              />
            </label>
            <label className="sm:col-span-2">
              <span className={field.label}>Bank details</span>
              <textarea
                name="company.bankDetails"
                rows={3}
                defaultValue={c.bankDetails}
                className={field.textarea}
              />
            </label>
          </div>
        </SettingsCard>

        <Card id="team" aria-labelledby="team-heading" className="scroll-mt-24">
          <CardHeader id="team-heading" title="Team and account" className="pb-1" />
          <ul className="flex flex-col gap-1 px-[18px] pb-[18px] text-[13.5px]">
            {owner && (
              <li>
                <Link href="/admin/users" className="font-semibold text-primary hover:underline">
                  Team members
                </Link>
                <span className="text-crm-muted"> · add people, reset passwords</span>
              </li>
            )}
            <li>
              <Link href="/admin/account" className="font-semibold text-primary hover:underline">
                My account
              </Link>
              <span className="text-crm-muted"> · change your password</span>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
