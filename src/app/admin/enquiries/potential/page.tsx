import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { setSenderKindAction } from "@/app/admin/email/actions";
import { ActionButton } from "@/components/crm/crm-form";
import { readTerms } from "@/components/crm/email-view";
import { composeMode, MailReader, type ComposeMode } from "@/components/crm/mail-reader";
import { RegisterPanel } from "@/components/crm/register-panel";
import { SupplierCapture } from "@/components/crm/supplier-capture";
import { ButtonLink, Card, Chip, EmptyState, PageHeader } from "@/components/crm/ui";
import { getDb, sql } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { catalogLookup, catalogueIngredients } from "@/lib/crm/catalog";
import { dateTime } from "@/lib/crm/dates";
import {
  emailCounts,
  getEmail,
  listEmails,
  ownAddresses,
  setEmailState,
  threadOf,
  type CrmEmail,
  type SenderKind,
} from "@/lib/crm/emails";
import { teamMembers } from "@/lib/crm/enquiries";
import { googleConfig, sharedAccount } from "@/lib/crm/google";
import { changeEmailState } from "@/lib/crm/mail-labels";
import { registerDefaults } from "@/lib/crm/register-defaults";
import { getSettings } from "@/lib/crm/settings";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Potential new" };

const steps = [
  "1 · Email scanned",
  "2 · Sorted: buyer, supplier or manufacturer",
  "3 · Buyer: mark fresh or reference",
  "4 · New Registered · code generated",
];

const kinds: { id: SenderKind; label: string; tone: "blue" | "teal" | "purple" }[] = [
  { id: "buyer", label: "New buyer", tone: "blue" },
  { id: "supplier", label: "New supplier", tone: "teal" },
  { id: "manufacturer", label: "New manufacturer", tone: "purple" },
];

const kindOf = (e: CrmEmail): SenderKind => e.reading.senderKind ?? "buyer";
const isForwarded = (e: CrmEmail) => Boolean(e.reading.forward?.forwarded);

function sinceText(date?: Date) {
  if (!date) return undefined;
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60_000));
  if (minutes < 1) return "Scanned just now";
  if (minutes < 60) return `Scanned ${minutes} min ago`;
  return `Scanned ${dateTime(date)}`;
}

export default async function PotentialPage({
  searchParams,
}: PageProps<"/admin/enquiries/potential">) {
  const user = await requireUser();
  const params = await searchParams;
  const filter =
    params.kind === "buyer" || params.kind === "supplier" || params.kind === "manufacturer"
      ? params.kind
      : undefined;
  const db = await getDb();
  const [{ rows }, counts, account] = await Promise.all([
    listEmails(db, { tab: "potential", senderKind: filter, limit: 100 }),
    emailCounts(db),
    googleConfig() ? sharedAccount(db) : Promise.resolve(undefined),
  ]);
  const selectedId = typeof params.id === "string" ? params.id : rows[0]?.id;
  const selected = selectedId ? await getEmail(db, selectedId) : undefined;
  if (selected?.unread && typeof params.id === "string") {
    await setEmailState(db, selected.id, { unread: false });
    selected.unread = false;
    const email = selected;
    after(async () => {
      await changeEmailState(await getDb(), email, { unread: false });
    });
  }
  const [settings, team, own, thread] = await Promise.all([
    getSettings(db),
    teamMembers(db),
    ownAddresses(db),
    selected ? threadOf(db, selected) : Promise.resolve([]),
  ]);
  const kind = selected ? kindOf(selected) : "buyer";
  const defaults =
    selected && !selected.enquiryId && kind === "buyer"
      ? await registerDefaults(db, selected, settings, catalogLookup(), own)
      : undefined;
  const suppliers =
    selected && kind !== "buyer"
      ? (
          await db.query(
            sql`SELECT id, name FROM suppliers WHERE status = 'active' ORDER BY name LIMIT 500`,
          )
        ).map((r) => ({ id: String(r.id), name: String(r.name) }))
      : [];
  const categories =
    kind !== "buyer" ? [...new Set(catalogueIngredients().map((i) => i.categoryLabel))].sort() : [];
  const hasChoice = typeof params.id === "string";
  const compose = composeMode(params.compose);
  const pageHref = (changes: Record<string, string | undefined>) => {
    const q = new URLSearchParams(
      Object.entries({ kind: filter, ...changes }).filter(([, v]) => v) as [string, string][],
    );
    return `/admin/enquiries/potential${q.size ? `?${q}` : ""}`;
  };
  const readerHref = (mode?: ComposeMode) => pageHref({ id: selected?.id, compose: mode });
  const filters: [SenderKind | undefined, string, number][] = [
    [undefined, "All", counts.potential],
    ["buyer", "Buyers", counts.potentialBuyers],
    ["supplier", "Suppliers", counts.potentialSuppliers],
    ["manufacturer", "Manufacturers", counts.potentialManufacturers],
  ];
  const scanned = sinceText(account?.lastSyncedAt);

  return (
    <>
      <PageHeader
        title="Potential new"
        description="New emails read by the scan and sorted as a new buyer, supplier or manufacturer. Buyers become enquiries when you register them as fresh or reference; suppliers and manufacturers are added to Suppliers."
      />
      <nav
        aria-label="View"
        className="flex self-start rounded-[10px] bg-[#e9eef5] p-1 text-[13px] font-semibold"
      >
        <span
          aria-current="page"
          className="rounded-[8px] bg-canvas px-3.5 py-1.5 text-crm-navy shadow-sm"
        >
          Potential new · {counts.potential}
        </span>
        <Link
          href="/admin/enquiries"
          className="rounded-[8px] px-3.5 py-1.5 text-crm-body hover:no-underline"
        >
          All enquiries
        </Link>
      </nav>
      <ol className="flex flex-wrap gap-2 text-xs font-semibold">
        {steps.map((s, i) => (
          <li
            key={s}
            className={cn(
              "rounded-full border px-3 py-1",
              i === 1
                ? "border-crm-navy bg-crm-navy text-white"
                : i === 0
                  ? "border-crm-green-soft bg-crm-green-soft text-crm-green"
                  : "border-crm-line bg-canvas text-crm-body",
            )}
          >
            {s}
          </li>
        ))}
      </ol>

      <div className="grid gap-5 crm:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <Card
          className={cn("self-start", hasChoice && "max-crm:hidden")}
          aria-labelledby="found-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
            <h2 id="found-heading" className="font-display text-[15px] font-bold text-crm-navy">
              Found in email · {counts.potential}
            </h2>
            {scanned ? (
              <Chip tone="green">{scanned}</Chip>
            ) : (
              <ButtonLink href="/admin/capture" tone="quiet" small>
                Capture email
              </ButtonLink>
            )}
          </div>
          <nav aria-label="Filter" className="flex flex-wrap gap-1.5 px-4 py-3">
            {filters.map(([k, label, n]) => (
              <Link
                key={label}
                href={pageHref({ kind: k })}
                aria-current={filter === k ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1 text-[13px] font-semibold hover:no-underline",
                  filter === k
                    ? "border-crm-navy bg-crm-navy text-white"
                    : "border-crm-line text-crm-body",
                )}
              >
                {label} · {n}
              </Link>
            ))}
          </nav>
          {rows.length === 0 ? (
            <EmptyState title="Nothing to sort">
              New emails from buyers, suppliers and manufacturers appear here. You can also{" "}
              <Link href="/admin/capture" className="text-primary underline">
                capture an email
              </Link>
              .
            </EmptyState>
          ) : (
            <ul className="border-t border-crm-row">
              {rows.map((e) => {
                const k = kindOf(e);
                const meta = kinds.find((x) => x.id === k)!;
                const active = e.id === selected?.id;
                const priceList = (e.reading.priceList?.length ?? 0) > 0;
                return (
                  <li key={e.id}>
                    <Link
                      href={pageHref({ id: e.id })}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "block border-b border-l-[3px] border-crm-row border-l-transparent px-4 py-3 hover:bg-crm-hover hover:no-underline",
                        active && "border-l-primary bg-crm-blue-soft/50",
                      )}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <b
                          className={cn(
                            "truncate text-[13.5px] text-ink",
                            e.unread && "font-extrabold",
                          )}
                        >
                          {e.reading.company?.company ||
                            e.reading.contact?.name ||
                            e.fromName ||
                            e.fromEmail}
                        </b>
                        <span className="shrink-0 text-xs text-crm-muted">
                          {dateTime(e.sentAt)}
                        </span>
                      </span>
                      <span className="block truncate text-[13px] font-semibold text-crm-navy">
                        {e.subject || "(no subject)"}
                      </span>
                      <span className="line-clamp-2 text-xs text-crm-muted">
                        {e.body.slice(0, 200)}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Chip tone={meta.tone}>{meta.label}</Chip>
                        {k === "buyer" ? (
                          <Chip tone={isForwarded(e) ? "amber" : "teal"}>
                            {isForwarded(e) ? "Forwarded by a business" : "Direct from customer"}
                          </Chip>
                        ) : null}
                        <span className="text-xs text-crm-muted">
                          {k === "buyer"
                            ? `Not registered · ${e.reading.enquiry?.likelihood ?? "low"}`
                            : `Not added${priceList ? " · price list attached" : ""}`}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {selected ? (
          <div className="flex min-w-0 flex-col gap-5">
            {hasChoice && (
              <Link href={pageHref({})} className="text-sm font-semibold text-primary crm:hidden">
                ← All potential new
              </Link>
            )}
            <MailReader
              email={selected}
              thread={thread}
              compose={compose}
              href={readerHref}
              own={own}
              terms={readTerms(selected)}
              sentFrom={account?.email}
              canModify={Boolean(account?.canModify)}
              chips={
                <>
                  {isForwarded(selected) && (
                    <Chip tone="amber">
                      Forwarded{thread.length > 1 ? ` · ${thread.length} messages` : ""}
                    </Chip>
                  )}
                  <Chip tone={kinds.find((x) => x.id === kind)!.tone}>
                    {kinds.find((x) => x.id === kind)!.label}
                  </Chip>
                </>
              }
              chip={
                isForwarded(selected) ? (
                  <Chip tone="blue">Reference</Chip>
                ) : kind === "buyer" ? (
                  <Chip tone="blue">Enquiry</Chip>
                ) : undefined
              }
            />

            {selected.enquiryId ? (
              <Card className="p-[18px] text-sm">
                Already registered as{" "}
                <Link
                  href={`/admin/enquiries/${selected.enquiryReference}`}
                  className="font-semibold text-primary"
                >
                  {selected.enquiryReference}
                </Link>
                .
              </Card>
            ) : (
              <Card className="p-[18px]" aria-labelledby="register-heading">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2
                    id="register-heading"
                    className="font-display text-base font-bold text-crm-navy"
                  >
                    {kind === "buyer" ? "Register this enquiry" : `Add this ${kind} to Suppliers`}
                  </h2>
                  <Chip tone="amber">Auto-filled · check</Chip>
                </div>
                <fieldset>
                  <legend className="mb-1.5 text-[12.5px] font-semibold text-crm-body">
                    Sorted as · read from the email
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {kinds.map((k) => (
                      <ActionButton
                        key={k.id}
                        action={setSenderKindAction}
                        fields={{ emailId: selected.id, kind: k.id }}
                        ariaPressed={kind === k.id}
                        className={cn(
                          "flex items-center gap-2 rounded-[10px] border px-3 py-2 text-[13px] font-semibold",
                          kind === k.id
                            ? "border-primary bg-crm-blue-soft text-crm-navy ring-1 ring-primary"
                            : "border-crm-line bg-canvas text-crm-body hover:bg-crm-hover",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-3.5 rounded-full border-2",
                            kind === k.id
                              ? "border-primary bg-primary shadow-[inset_0_0_0_2px_white]"
                              : "border-crm-outline",
                          )}
                        />
                        {k.label}
                      </ActionButton>
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-crm-muted">
                    Change it if the scan got it wrong. A supplier or manufacturer email is added to
                    Suppliers instead of becoming an enquiry.
                  </p>
                </fieldset>
                <div className="mt-4">
                  {defaults ? (
                    <RegisterPanel defaults={defaults} team={team} ownerId={user.id} />
                  ) : kind !== "buyer" ? (
                    <SupplierCapture
                      selected={selected}
                      categories={categories}
                      suppliers={suppliers}
                      defaultType={kind === "supplier" ? "distributor" : "manufacturer"}
                    />
                  ) : null}
                </div>
              </Card>
            )}
          </div>
        ) : (
          <Card className="self-start">
            <EmptyState title="Nothing in Potential new">
              When Gmail is connected, new emails are read every few minutes. Meanwhile, use Capture
              from email for a .msg or .eml file.
            </EmptyState>
          </Card>
        )}
      </div>
    </>
  );
}
