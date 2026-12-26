import type { Metadata } from "next";
import { KnownCompanyBanner } from "@/components/crm/known-company-banner";
import { PartyMark } from "@/components/crm/party-mark";
import { emailHtml } from "@/lib/crm/email-html";
import Link from "next/link";
import { Flag } from "lucide-react";
import { after } from "next/server";
import { categoryChip, readTerms } from "@/components/crm/email-view";
import { composeMode, MailReader, type ComposeMode } from "@/components/crm/mail-reader";
import { RegisterPanel } from "@/components/crm/register-panel";
import { SupplierCapture } from "@/components/crm/supplier-capture";
import { btn, ButtonLink, Card, Chip, EmptyState, field, PageHeader } from "@/components/crm/ui";
import { getDb, sql } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { catalogLookup, catalogueIngredients } from "@/lib/crm/catalog";
import { dateTime } from "@/lib/crm/dates";
import {
  emailCounts,
  getEmail,
  setEmailState,
  listEmails,
  mailboxCounts,
  otherSide,
  type EmailBox,
  type MailParty,
  ownAddresses,
  threadOf,
  type EmailTab,
} from "@/lib/crm/emails";
import { teamMembers } from "@/lib/crm/enquiries";
import { googleConfig, sharedAccount } from "@/lib/crm/google";
import { registerDefaults } from "@/lib/crm/register-defaults";
import { getSettings } from "@/lib/crm/settings";
import { cn } from "@/lib/utils";
import { changeEmailState } from "@/lib/crm/mail-labels";

export const metadata: Metadata = { title: "Email" };

const tabs: [EmailTab, string][] = [
  ["all", "All"],
  ["unlinked", "Not linked"],
  ["customers", "Customers"],
  ["suppliers", "Suppliers"],
  ["flagged", "Flagged"],
];

const PAGE = 60;
const MAX_SHOWN = 1000;

const boxes: [EmailBox, string][] = [
  ["inbox", "Inbox"],
  ["sent", "Sent"],
  ["all", "All mail"],
];

const partyChip = (party: MailParty | undefined) =>
  party ? (
    <Chip tone={party === "buyer" ? "blue" : "teal"}>
      {party === "buyer" ? "Buyer" : party === "supplier" ? "Supplier" : "Manufacturer"}
    </Chip>
  ) : null;

const href = (params: Record<string, string | undefined>) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
  return `/admin/email${q.size ? `?${q}` : ""}`;
};

export default async function EmailPage({ searchParams }: PageProps<"/admin/email">) {
  const user = await requireUser();
  const params = await searchParams;
  const tab = (tabs.find(([t]) => t === params.tab)?.[0] ?? "all") as EmailTab;
  // Folders, as in a mailbox: Inbox (received) first, Sent, or everything.
  const box = (boxes.find(([b]) => b === params.box)?.[0] ?? "inbox") as EmailBox;
  const boxParam = box === "inbox" ? undefined : box;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  // How many emails the list shows: 60 at first, 60 more each time "Show more" is clicked.
  const shown = Math.min(
    MAX_SHOWN,
    Math.max(PAGE, Math.ceil((Number(params.n) || PAGE) / PAGE) * PAGE),
  );
  const n = shown > PAGE ? String(shown) : undefined;
  const db = await getDb();
  const [list, counts, totals, account] = await Promise.all([
    listEmails(db, { tab, box, query: q || undefined, limit: shown }),
    mailboxCounts(db, box),
    emailCounts(db),
    googleConfig() ? sharedAccount(db) : Promise.resolve(undefined),
  ]);
  const selectedId = typeof params.id === "string" ? params.id : list.rows[0]?.id;
  const selected = selectedId ? await getEmail(db, selectedId) : undefined;
  const [thread, html] = selected
    ? await Promise.all([threadOf(db, selected), emailHtml(db, selected)])
    : [[], undefined];
  // Opening an email marks it read, in Gmail too when the mailbox allows it.
  if (selected?.unread && typeof params.id === "string") {
    await setEmailState(db, selected.id, { unread: false });
    selected.unread = false;
    const email = selected;
    after(async () => {
      await changeEmailState(await getDb(), email, { unread: false });
    });
  }
  const compose = composeMode(params.compose);
  const [settings, team, own] = await Promise.all([
    getSettings(db),
    teamMembers(db),
    ownAddresses(db),
  ]);
  const canRegister =
    selected && !selected.enquiryId && !selected.supplierId && selected.direction === "in";
  const defaults = canRegister
    ? await registerDefaults(db, selected, settings, catalogLookup(), own)
    : undefined;
  const suppliers = selected
    ? await db.query(
        sql`SELECT id, name FROM suppliers WHERE status = 'active' ORDER BY name LIMIT 500`,
      )
    : [];
  const categories = [...new Set(catalogueIngredients().map((i) => i.categoryLabel))].sort();
  const priceList = selected?.reading.priceList ?? [];
  const looksLikeSupplier = Boolean(selected?.reading.supplierSuggestion || priceList.length);
  const hasChoice = typeof params.id === "string";
  const hasSide = Boolean(
    selected && (defaults || selected.enquiryId || selected.direction === "in"),
  );
  const readerHref = (mode?: ComposeMode) =>
    href({
      box: boxParam,
      tab: tab === "all" ? undefined : tab,
      q: q || undefined,
      n,
      id: selected?.id,
      compose: mode,
    });

  return (
    <>
      <PageHeader
        title="Email"
        description={
          account
            ? `Gmail · ${account.email}. Replies and new enquiries arrive here by themselves.`
            : "Emails captured from files and sent from the CRM. Connect Gmail in Settings to bring in new mail automatically."
        }
        actions={
          <>
            <ButtonLink href="/admin/enquiries/potential" tone="outline">
              Potential · {totals.potential}
            </ButtonLink>
            <ButtonLink href="/admin/capture" tone="primary">
              Capture email
            </ButtonLink>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 crm:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,340px)]">
        <Card
          className={cn(
            "self-start crm:sticky crm:top-5 crm:flex crm:max-h-[calc(100dvh-2.5rem)] crm:flex-col",
            hasChoice && "max-crm:hidden",
          )}
          aria-label="Mail"
        >
          <form action="/admin/email" role="search" className="px-3 pt-3">
            <input type="hidden" name="tab" value={tab === "all" ? "" : tab} />
            {boxParam && <input type="hidden" name="box" value={boxParam} />}
            <label htmlFor="mail-search" className="sr-only">
              Search mail
            </label>
            <input
              id="mail-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Search mail, enquiries, suppliers…"
              className={field.input}
            />
          </form>
          <nav
            aria-label="Folders"
            className="mx-3 mt-3 grid grid-cols-3 rounded-[10px] bg-crm-head p-1 text-[13px] font-semibold"
          >
            {boxes.map(([b, label]) => (
              <Link
                key={b}
                href={href({
                  box: b === "inbox" ? undefined : b,
                  tab: tab === "all" ? undefined : tab,
                  q: q || undefined,
                })}
                aria-current={box === b ? "page" : undefined}
                className={cn(
                  "rounded-[8px] px-2 py-1.5 text-center hover:no-underline",
                  box === b ? "bg-white text-crm-navy shadow-sm" : "text-crm-body",
                )}
              >
                {label}
                {b === "inbox" ? ` · ${counts.inbox}` : b === "sent" ? ` · ${counts.sent}` : ""}
              </Link>
            ))}
          </nav>
          <nav aria-label="Filter" className="flex flex-wrap gap-1.5 px-3 py-3">
            {tabs.map(([t, label]) => (
              <Link
                key={t}
                href={href({ box: boxParam, tab: t === "all" ? undefined : t, q: q || undefined })}
                aria-current={tab === t ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1 text-[13px] font-semibold hover:no-underline",
                  tab === t
                    ? "border-crm-navy bg-crm-navy text-white"
                    : "border-crm-line text-crm-body",
                )}
              >
                {label} · {counts[t as Exclude<EmailTab, "potential">]}
              </Link>
            ))}
          </nav>
          {list.rows.length === 0 ? (
            <EmptyState title={q ? "No emails match" : "No emails yet"}>
              {q ? "Try another word." : "Captured and synced emails appear here."}
            </EmptyState>
          ) : (
            <div className="border-t border-crm-row crm:min-h-0 crm:flex-1 crm:overflow-y-auto">
              <ul>
                {list.rows.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={href({
                        box: boxParam,
                        tab: tab === "all" ? undefined : tab,
                        q: q || undefined,
                        n,
                        id: e.id,
                      })}
                      aria-current={e.id === selected?.id ? "true" : undefined}
                      className={cn(
                        "block border-b border-l-[3px] border-crm-row border-l-transparent px-3.5 py-3 hover:bg-crm-hover hover:no-underline",
                        e.id === selected?.id && "border-l-primary bg-crm-blue-soft/50",
                      )}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span
                          className={cn(
                            "flex min-w-0 items-center gap-1.5 text-[13.5px] text-ink",
                            e.unread ? "font-extrabold" : "font-bold",
                          )}
                        >
                          {e.unread && (
                            <span
                              aria-hidden="true"
                              className="size-2 shrink-0 rounded-full bg-primary"
                            />
                          )}
                          <span className="truncate">
                            {e.direction === "out"
                              ? `To ${e.to[0] ?? ""}`
                              : e.supplierName || e.fromName || e.fromEmail}
                          </span>
                          {e.unread && <span className="sr-only">(unread)</span>}
                          {e.flagged && (
                            <Flag
                              aria-label="Flagged"
                              className="size-3.5 shrink-0 fill-current text-crm-red"
                            />
                          )}
                        </span>
                        <span className="shrink-0 text-xs text-crm-muted">
                          {dateTime(e.sentAt)}
                        </span>
                      </span>
                      <span className="block truncate text-[13px] font-semibold text-crm-navy">
                        {e.subject || "(no subject)"}
                      </span>
                      <span className="line-clamp-2 text-xs text-crm-muted">
                        {e.body.slice(0, 160)}
                      </span>
                      <span className="mt-1.5 flex flex-wrap gap-1.5">
                        {partyChip(e.party)}
                        {categoryChip(e)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="flex flex-col items-center gap-2 px-3 py-3 text-xs text-crm-muted">
                Showing {list.rows.length} of {list.total}
                {list.total > list.rows.length && shown < MAX_SHOWN && (
                  <Link
                    href={href({
                      box: boxParam,
                      tab: tab === "all" ? undefined : tab,
                      q: q || undefined,
                      n: String(shown + PAGE),
                      id: selected?.id,
                    })}
                    scroll={false}
                    className={cn(btn.base, btn.outline, btn.small)}
                  >
                    Show {Math.min(PAGE, list.total - list.rows.length)} more
                  </Link>
                )}
              </p>
            </div>
          )}
        </Card>

        {selected ? (
          // The open email stays in view while the panels beside it scroll; a long email scrolls
          // inside its own column.
          <div
            className={cn(
              "flex min-w-0 flex-col gap-4 crm:sticky crm:top-5 crm:max-h-[calc(100dvh-2.5rem)] crm:self-start crm:overflow-y-auto",
              // Nothing to show beside it (mail sent, say): the email takes the space.
              !hasSide && "crm:col-span-2",
            )}
          >
            {hasChoice && (
              <Link
                href={href({ box: boxParam, tab: tab === "all" ? undefined : tab })}
                className="text-sm font-semibold text-primary crm:hidden"
              >
                ← {boxes.find(([b]) => b === box)?.[1]}
              </Link>
            )}
            <MailReader
              email={selected}
              thread={thread}
              compose={compose}
              href={readerHref}
              own={own}
              terms={readTerms(selected)}
              chips={categoryChip(selected)}
              sentFrom={account?.email}
              canModify={Boolean(account?.canModify)}
              html={html}
              mark={
                <>
                  <PartyMark
                    key={selected.id}
                    emailId={selected.id}
                    party={selected.party}
                    address={otherSide(selected, own)}
                  />
                  <KnownCompanyBanner
                    address={otherSide(selected, own)}
                    name={selected.direction === "in" ? selected.fromName : ""}
                  />
                </>
              }
              note={
                selected.reading.prices &&
                (selected.reading.prices.overall.price !== undefined ||
                  selected.reading.prices.perProduct.length > 0) ? (
                  <p className="rounded-[10px] bg-crm-teal-soft px-3 py-2 text-[13px] text-crm-teal">
                    Prices were read from this reply. Confirm them on the supplier&apos;s panel in
                    the enquiry.
                  </p>
                ) : (
                  <p className="rounded-[10px] border border-crm-line bg-canvas px-3 py-2 text-xs text-crm-muted">
                    Highlighted words were read into the capture panel. Check them before
                    registering.
                  </p>
                )
              }
            />
          </div>
        ) : (
          <Card className="self-start crm:col-span-2">
            <EmptyState title="No email selected" />
          </Card>
        )}

        {selected && hasSide && (
          <div className="flex min-w-0 flex-col gap-4">
            {defaults && (
              <Card className="p-[18px]" aria-labelledby="reg-heading">
                <details open={(selected.reading.senderKind ?? "buyer") === "buyer" || undefined}>
                  <summary className="cursor-pointer">
                    <span
                      id="reg-heading"
                      className="font-display text-base font-bold text-crm-navy"
                    >
                      Register as enquiry
                    </span>
                    <span className="block text-xs text-crm-teal">Auto-filled from this email</span>
                  </summary>
                  <div className="mt-3">
                    <RegisterPanel defaults={defaults} team={team} ownerId={user.id} compact />
                  </div>
                </details>
              </Card>
            )}
            {!selected.enquiryId && selected.direction === "in" && (
              <Card className="p-[18px]" aria-labelledby="sup-heading">
                <details
                  open={
                    looksLikeSupplier ||
                    Boolean(selected.supplierId) ||
                    (selected.reading.senderKind ?? "buyer") !== "buyer" ||
                    undefined
                  }
                >
                  <summary className="cursor-pointer">
                    <span
                      id="sup-heading"
                      className="font-display text-base font-bold text-crm-navy"
                    >
                      Capture as supplier / manufacturer
                    </span>
                    <span className="block text-xs text-crm-muted">
                      {selected.supplierId
                        ? `Already linked to ${selected.supplierName}`
                        : looksLikeSupplier
                          ? "A product list was found in the attachments"
                          : "For emails from a new supplier, e.g. with a price list"}
                    </span>
                  </summary>
                  <div className="mt-3">
                    <SupplierCapture
                      selected={selected}
                      categories={categories}
                      suppliers={suppliers.map((r) => ({ id: String(r.id), name: String(r.name) }))}
                      defaultType={
                        selected.reading.senderKind === "supplier" ? "distributor" : "manufacturer"
                      }
                    />
                  </div>
                </details>
              </Card>
            )}
            {selected.enquiryId && (
              <Card className="p-[18px] text-[13px] text-crm-body">
                <Chip tone="green">Linked</Chip>
                <p className="mt-2">
                  This email is on{" "}
                  <Link
                    href={`/admin/enquiries/${selected.enquiryReference}?view=all`}
                    className="font-semibold text-primary"
                  >
                    {selected.enquiryReference}
                  </Link>
                  {selected.supplierName
                    ? `, on ${selected.supplierName}'s side`
                    : ", on the buyer side"}
                  .
                </p>
              </Card>
            )}
          </div>
        )}
      </div>
    </>
  );
}
