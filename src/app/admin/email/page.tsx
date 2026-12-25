import type { Metadata } from "next";
import Link from "next/link";
import { CrmForm } from "@/components/crm/crm-form";
import { categoryChip, EmailMessage, readTerms } from "@/components/crm/email-view";
import { RegisterPanel } from "@/components/crm/register-panel";
import { ButtonLink, Card, Chip, EmptyState, field, PageHeader } from "@/components/crm/ui";
import { getDb, sql } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { supplierTypes } from "@/lib/admin/supplier-values";
import { catalogLookup, catalogueIngredients } from "@/lib/crm/catalog";
import { dateTime } from "@/lib/crm/dates";
import {
  emailCounts,
  getEmail,
  listEmails,
  ownAddresses,
  threadOf,
  type EmailTab,
} from "@/lib/crm/emails";
import { teamMembers } from "@/lib/crm/enquiries";
import { googleConfig, sharedAccount } from "@/lib/crm/google";
import { registerDefaults } from "@/lib/crm/register-defaults";
import { getSettings } from "@/lib/crm/settings";
import { cn } from "@/lib/utils";
import { addToEnquiryAction, createSupplierFromEmailAction, replyEmailAction } from "./actions";

export const metadata: Metadata = { title: "Email" };

const tabs: [EmailTab, string][] = [
  ["all", "All"],
  ["unlinked", "Not linked"],
  ["customers", "Customers"],
  ["suppliers", "Suppliers"],
];

const href = (params: Record<string, string | undefined>) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
  return `/admin/email${q.size ? `?${q}` : ""}`;
};

export default async function EmailPage({ searchParams }: PageProps<"/admin/email">) {
  const user = await requireUser();
  const params = await searchParams;
  const tab = (tabs.find(([t]) => t === params.tab)?.[0] ?? "all") as EmailTab;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const db = await getDb();
  const [list, counts, account] = await Promise.all([
    listEmails(db, { tab, query: q || undefined, limit: 60 }),
    emailCounts(db),
    googleConfig() ? sharedAccount(db) : Promise.resolve(undefined),
  ]);
  const selectedId = typeof params.id === "string" ? params.id : list.rows[0]?.id;
  const selected = selectedId ? await getEmail(db, selectedId) : undefined;
  const thread = selected ? await threadOf(db, selected) : [];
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
  const company = selected?.reading.company;
  const priceList = selected?.reading.priceList ?? [];
  const looksLikeSupplier = Boolean(selected?.reading.supplierSuggestion || priceList.length);
  const hasChoice = typeof params.id === "string";
  const replyTo = selected
    ? selected.direction === "in"
      ? selected.fromEmail
      : selected.to.join(", ")
    : "";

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
              Potential · {counts.potential}
            </ButtonLink>
            <ButtonLink href="/admin/capture" tone="primary">
              Capture email
            </ButtonLink>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 crm:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,340px)]">
        <Card className={cn("self-start", hasChoice && "max-crm:hidden")} aria-label="Mail">
          <form action="/admin/email" role="search" className="px-3 pt-3">
            <input type="hidden" name="tab" value={tab === "all" ? "" : tab} />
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
          <nav aria-label="Filter" className="flex flex-wrap gap-1.5 px-3 py-3">
            {tabs.map(([t, label]) => (
              <Link
                key={t}
                href={href({ tab: t === "all" ? undefined : t, q: q || undefined })}
                aria-current={tab === t ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1 text-[13px] font-semibold hover:no-underline",
                  tab === t
                    ? "border-crm-navy bg-crm-navy text-white"
                    : "border-crm-line text-crm-body",
                )}
              >
                {label}
                {t === "all" ? ` · ${counts.all}` : t === "unlinked" ? ` · ${counts.unlinked}` : ""}
              </Link>
            ))}
          </nav>
          {list.rows.length === 0 ? (
            <EmptyState title={q ? "No emails match" : "No emails yet"}>
              {q ? "Try another word." : "Captured and synced emails appear here."}
            </EmptyState>
          ) : (
            <ul className="border-t border-crm-row">
              {list.rows.map((e) => (
                <li key={e.id}>
                  <Link
                    href={href({
                      tab: tab === "all" ? undefined : tab,
                      q: q || undefined,
                      id: e.id,
                    })}
                    aria-current={e.id === selected?.id ? "true" : undefined}
                    className={cn(
                      "block border-b border-l-[3px] border-crm-row border-l-transparent px-3.5 py-3 hover:bg-crm-hover hover:no-underline",
                      e.id === selected?.id && "border-l-primary bg-crm-blue-soft/50",
                    )}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <b className="truncate text-[13.5px] text-ink">
                        {e.direction === "out"
                          ? `To ${e.to[0] ?? ""}`
                          : e.supplierName || e.fromName || e.fromEmail}
                      </b>
                      <span className="shrink-0 text-xs text-crm-muted">{dateTime(e.sentAt)}</span>
                    </span>
                    <span className="block truncate text-[13px] font-semibold text-crm-navy">
                      {e.subject || "(no subject)"}
                    </span>
                    <span className="line-clamp-2 text-xs text-crm-muted">
                      {e.body.slice(0, 160)}
                    </span>
                    <span className="mt-1.5 block">{categoryChip(e)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {selected ? (
          <div className="flex min-w-0 flex-col gap-4">
            {hasChoice && (
              <Link
                href={href({ tab: tab === "all" ? undefined : tab })}
                className="text-sm font-semibold text-primary crm:hidden"
              >
                ← All mail
              </Link>
            )}
            <Card className="p-[18px]">
              <h2 className="font-display text-lg font-bold break-words text-crm-navy">
                {selected.subject || "(no subject)"}
              </h2>
              <div className="mt-1 mb-3 flex flex-wrap gap-2">
                {categoryChip(selected)}
                {selected.enquiryReference && (
                  <ButtonLink
                    href={`/admin/enquiries/${selected.enquiryReference}?view=all`}
                    small
                    tone="quiet"
                  >
                    Open {selected.enquiryReference}
                  </ButtonLink>
                )}
                {selected.supplierId && (
                  <ButtonLink href={`/admin/suppliers/${selected.supplierId}`} small tone="quiet">
                    Supplier profile
                  </ButtonLink>
                )}
              </div>
              <div className="flex flex-col divide-y divide-crm-row">
                {thread.map((m) => (
                  <div key={m.id} className="py-4 first:pt-0 last:pb-0">
                    <EmailMessage email={m} terms={m.id === selected.id ? readTerms(m) : []} />
                    {m.status === "failed" && (
                      <p role="alert" className="mt-2 text-xs font-semibold text-crm-red">
                        Not sent: {m.error}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {selected.reading.prices &&
                (selected.reading.prices.overall.price !== undefined ||
                  selected.reading.prices.perProduct.length > 0) && (
                  <p className="mt-3 rounded-[10px] bg-crm-teal-soft px-3 py-2 text-[13px] text-crm-teal">
                    Prices were read from this reply. Confirm them on the supplier&apos;s panel in
                    the enquiry.
                  </p>
                )}
            </Card>

            <Card className="p-[18px]" aria-labelledby="reply-heading">
              <h2
                id="reply-heading"
                className="mb-2 font-display text-base font-bold text-crm-navy"
              >
                Reply
              </h2>
              <CrmForm
                action={replyEmailAction}
                submitLabel="Send reply"
                pendingLabel="Sending…"
                resetOnSuccess
              >
                <input type="hidden" name="emailId" value={selected.id} />
                <label className="block">
                  <span className={field.label}>To</span>
                  <input name="to" defaultValue={replyTo} className={field.input} />
                </label>
                <label className="mt-2 block">
                  <span className={field.label}>Message</span>
                  <textarea name="text" rows={6} className={field.textarea} />
                </label>
                <p className={field.hint}>
                  Sent in the same thread{account ? `, from ${account.email}` : ""}.
                </p>
              </CrmForm>
            </Card>

            {!selected.enquiryId && (
              <Card className="p-[18px]" aria-labelledby="link-heading">
                <h2
                  id="link-heading"
                  className="mb-2 font-display text-base font-bold text-crm-navy"
                >
                  Link to enquiry
                </h2>
                <CrmForm action={addToEnquiryAction} submitLabel="Link" small inline>
                  <input type="hidden" name="emailId" value={selected.id} />
                  <label className="min-w-[220px] flex-1">
                    <span className={field.label}>Enquiry code</span>
                    <input
                      name="reference"
                      required
                      placeholder="EI-ENQ-2026-10023"
                      className={field.input}
                    />
                  </label>
                </CrmForm>
              </Card>
            )}
          </div>
        ) : (
          <Card className="self-start crm:col-span-2">
            <EmptyState title="No email selected" />
          </Card>
        )}

        {selected && (
          <div className="flex min-w-0 flex-col gap-4">
            {defaults && (
              <Card className="p-[18px]" aria-labelledby="reg-heading">
                <h2 id="reg-heading" className="font-display text-base font-bold text-crm-navy">
                  Register as enquiry
                </h2>
                <p className="mb-3 text-xs text-crm-teal">Auto-filled from this email</p>
                <RegisterPanel defaults={defaults} team={team} ownerId={user.id} compact />
              </Card>
            )}
            {!selected.enquiryId && selected.direction === "in" && (
              <Card className="p-[18px]" aria-labelledby="sup-heading">
                <details open={looksLikeSupplier || Boolean(selected.supplierId) || undefined}>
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
                  <CrmForm
                    action={createSupplierFromEmailAction}
                    submitLabel="Create supplier"
                    className="mt-3"
                  >
                    <input type="hidden" name="emailId" value={selected.id} />
                    <div className="grid gap-2.5">
                      <label>
                        <span className={field.label}>Company name</span>
                        <input
                          name="name"
                          defaultValue={company?.company ?? ""}
                          className={field.input}
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <label>
                          <span className={field.label}>Type</span>
                          <select name="type" defaultValue="manufacturer" className={field.input}>
                            {supplierTypes.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          <span className={field.label}>City</span>
                          <input
                            name="city"
                            defaultValue={company?.city ?? ""}
                            className={field.input}
                          />
                        </label>
                      </div>
                      <input type="hidden" name="state" value={company?.state ?? ""} />
                      <div className="grid grid-cols-2 gap-2.5">
                        <label>
                          <span className={field.label}>Contact person</span>
                          <input
                            name="contactName"
                            defaultValue={company?.contact || selected.fromName}
                            className={field.input}
                          />
                        </label>
                        <label>
                          <span className={field.label}>Phone</span>
                          <input
                            name="phone"
                            defaultValue={company?.phone ?? ""}
                            className={field.input}
                          />
                        </label>
                      </div>
                      <label>
                        <span className={field.label}>Email</span>
                        <input
                          name="email"
                          type="email"
                          defaultValue={selected.fromEmail}
                          className={field.input}
                        />
                      </label>
                      <label>
                        <span className={field.label}>GSTIN</span>
                        <input
                          name="gstin"
                          defaultValue={company?.gstin ?? ""}
                          className={field.input}
                        />
                      </label>
                      <fieldset>
                        <legend className={field.label}>Categories</legend>
                        <div className="flex flex-wrap gap-1.5">
                          {categories.map((c) => (
                            <label
                              key={c}
                              className="flex items-center gap-1.5 rounded-full border border-crm-line px-2.5 py-1 text-xs"
                            >
                              <input
                                type="checkbox"
                                name="category"
                                value={c}
                                className="size-3.5 accent-primary"
                              />
                              {c}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <div className="rounded-[10px] border border-dashed border-crm-line p-3 text-xs text-crm-muted">
                        {priceList.length ? (
                          <>
                            <p className="font-semibold text-ink">
                              Product list from attachments · {priceList.length} products
                            </p>
                            <ul className="mt-1 max-h-40 overflow-y-auto">
                              {priceList.slice(0, 30).map((p, i) => (
                                <li key={i}>
                                  {p.name}
                                  {p.cas ? ` · CAS ${p.cas}` : ""}
                                  {p.price !== undefined ? ` · ₹ ${p.price}/${p.unit}` : ""}
                                </li>
                              ))}
                            </ul>
                            <label className="mt-2 flex items-center gap-2 text-[13px] text-ink">
                              <input
                                type="checkbox"
                                name="importPriceList"
                                value="yes"
                                defaultChecked
                                className="size-4 accent-primary"
                              />
                              Add these products to the supplier
                            </label>
                          </>
                        ) : (
                          "No price list in this email. An attached Excel or CSV list is read for products, CAS numbers and prices."
                        )}
                      </div>
                    </div>
                  </CrmForm>
                  <CrmForm
                    action={createSupplierFromEmailAction}
                    submitLabel="Add to this supplier"
                    tone="outline"
                    small
                    className="mt-3"
                  >
                    <input type="hidden" name="emailId" value={selected.id} />
                    {priceList.length > 0 && (
                      <input type="hidden" name="importPriceList" value="yes" />
                    )}
                    <label className="block">
                      <span className={field.label}>Or add to an existing supplier</span>
                      <select name="supplierId" required className={field.input} defaultValue="">
                        <option value="" disabled>
                          Choose a supplier
                        </option>
                        {suppliers.map((s) => (
                          <option key={String(s.id)} value={String(s.id)}>
                            {String(s.name)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </CrmForm>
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
