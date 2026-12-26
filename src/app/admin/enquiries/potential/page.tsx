import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import type { ReactNode } from "react";
import { setSenderKindAction } from "@/app/admin/email/actions";
import { ActionButton } from "@/components/crm/crm-form";
import { readTerms } from "@/components/crm/email-view";
import { composeMode, MailReader, type ComposeMode } from "@/components/crm/mail-reader";
import {
  PotentialList,
  SelectedActions,
  SummaryBox,
  type PotentialRow,
} from "@/components/crm/potential-list";
import { RegisterPanel } from "@/components/crm/register-panel";
import { SupplierCapture } from "@/components/crm/supplier-capture";
import { Card, Chip, EmptyState, PageHeader, type Tone } from "@/components/crm/ui";
import { getDb, sql } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { catalogLookup, catalogueIngredients } from "@/lib/crm/catalog";
import { claudeConfigured, type ClaudeReading, type Confidence } from "@/lib/crm/claude";
import { claudeMonth, readingOf } from "@/lib/crm/claude-capture";
import { dateTime } from "@/lib/crm/dates";
import {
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

const steps: [string, string, boolean][] = [
  ["Email arrives", "contact@exinovia.com", false],
  ["Claude reads it", "body, signature and attachments", true],
  ["You accept or fix", "one by one or in a batch", false],
  ["Added to the CRM", "buyer → New Registered with a code · supplier → Suppliers", false],
];

const kinds: { id: SenderKind; label: string; tone: "blue" | "teal" | "purple" }[] = [
  { id: "buyer", label: "New buyer", tone: "blue" },
  { id: "supplier", label: "New supplier", tone: "teal" },
  { id: "manufacturer", label: "New manufacturer", tone: "purple" },
];

type Tab = "buyers" | "suppliers" | "manufacturers" | "other";
const tabOf = (r: ClaudeReading): Tab =>
  r.type === "buyer_fresh" || r.type === "buyer_reference"
    ? "buyers"
    : r.type === "supplier"
      ? "suppliers"
      : r.type === "manufacturer"
        ? "manufacturers"
        : "other";

const typeMeta: Record<ClaudeReading["type"], [string, Tone]> = {
  buyer_fresh: ["New buyer · fresh", "blue"],
  buyer_reference: ["New buyer · reference", "blue"],
  supplier: ["New supplier", "teal"],
  manufacturer: ["New manufacturer", "green"],
  not_enquiry: ["Not an enquiry", "grey"],
};

const isBuyer = (r: ClaudeReading) => r.type === "buyer_fresh" || r.type === "buyer_reference";
const kindOf = (e: CrmEmail): SenderKind => e.reading.senderKind ?? "buyer";
const isForwarded = (e: CrmEmail) => Boolean(e.reading.forward?.forwarded);
const PAGE = 6;

function readLabel(r: ClaudeReading, e: CrmEmail) {
  const by = r.by === "claude" ? "Claude read" : "Read by rules";
  if (r.by === "rules" && e.reading.claudeError) return "Claude could not read it · rules used";
  if (isBuyer(r)) return `${by} ${r.read} of ${r.of} fields`;
  if (r.type === "not_enquiry") return `${by} · skipped`;
  return `${by} ${r.ingredients.length} ${r.ingredients.length === 1 ? "ingredient" : "ingredients"}`;
}

function titleOf(r: ClaudeReading, e: CrmEmail) {
  if (isBuyer(r)) {
    const poc = r.fields.poc?.value;
    const company = r.fields.company?.value;
    const both = [poc, company].filter(Boolean).join(" · ");
    return both || e.fromName || e.fromEmail;
  }
  return r.supplier?.company || e.fromName || e.fromEmail;
}

function sinceText(iso?: string) {
  if (!iso) return undefined;
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "last read just now";
  if (minutes < 60) return `last read ${minutes} min ago`;
  return `last read ${dateTime(new Date(iso))}`;
}

function Mark({ confidence }: { confidence?: Confidence }) {
  if (confidence === "check") return <Chip tone="amber">Please check</Chip>;
  if (confidence === "missing") return <Chip tone="red">Not in email</Chip>;
  return null;
}

function FieldRow({
  label,
  children,
  confidence,
}: {
  label: string;
  children: ReactNode;
  confidence?: Confidence;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-crm-row py-2.5 text-[13px] last:border-0">
      <dt className="shrink-0 text-crm-muted">{label}</dt>
      <dd className="flex min-w-0 items-start justify-end gap-2 text-right font-semibold text-ink">
        <span className="min-w-0 break-words">{children}</span>
        <Mark confidence={confidence} />
      </dd>
    </div>
  );
}

const worst = (list: Confidence[]): Confidence | undefined =>
  list.includes("missing") ? "missing" : list.includes("check") ? "check" : undefined;

function SelectedPanel({
  email,
  reading,
  editHref,
  canRead,
}: {
  email: CrmEmail;
  reading: ClaudeReading;
  editHref: string;
  canRead: boolean;
}) {
  const f = reading.fields;
  const show = (id: keyof ClaudeReading["fields"]) => f[id]?.value || "—";
  const conf = (id: keyof ClaudeReading["fields"]) => f[id]?.confidence;
  const buyer = isBuyer(reading);
  const name = buyer ? f.poc?.value || titleOf(reading, email) : titleOf(reading, email);
  const delivery = [
    f.city?.value,
    f.deliveryDate?.value ? `by ${f.deliveryDate.value.replace(/^by\s+/i, "")}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const acceptLabel = buyer
    ? "Accept · create enquiry"
    : reading.type === "not_enquiry"
      ? "Accept · set aside"
      : `Accept · add ${reading.type}`;
  return (
    <Card className="p-4" aria-labelledby="selected-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="selected-heading" className="font-display text-[15px] font-bold text-crm-navy">
          Selected · {name}
        </h2>
        {reading.attachmentsRead > 0 ? (
          <Chip>
            {reading.attachmentsRead} {reading.attachmentsRead === 1 ? "attachment" : "attachments"}{" "}
            read
          </Chip>
        ) : reading.by === "rules" ? (
          <Chip>Read by rules</Chip>
        ) : null}
      </div>
      <SummaryBox className="mt-3 text-[13px]">{reading.summary}</SummaryBox>
      {email.reading.claudeError && reading.by === "rules" && (
        <p className="mt-2 text-xs text-crm-red">{email.reading.claudeError}</p>
      )}
      <dl className="mt-3">
        <FieldRow label="Type">{typeMeta[reading.type][0]}</FieldRow>
        {buyer ? (
          <>
            {reading.type === "buyer_reference" && (
              <FieldRow label="Referred by" confidence={conf("referrer")}>
                {show("referrer")}
              </FieldRow>
            )}
            <FieldRow label="Buyer" confidence={conf("company")}>
              {show("company")}
            </FieldRow>
            <FieldRow label="POC" confidence={worst([conf("poc") ?? "sure"])}>
              {[f.poc?.value, f.designation?.value].filter(Boolean).join(" · ") || "—"}
            </FieldRow>
            <FieldRow label="Email" confidence={conf("email")}>
              {show("email")}
            </FieldRow>
            <FieldRow label="Phone" confidence={conf("phone")}>
              {show("phone")}
            </FieldRow>
            <FieldRow
              label="Products"
              confidence={
                reading.products.length
                  ? worst(reading.products.map((p) => p.confidence))
                  : "missing"
              }
            >
              {reading.products.length
                ? reading.products.map((p, i) => (
                    <span key={i} className="block">
                      {p.name}
                      {p.quantity !== null ? ` ${p.quantity} ${p.unit}` : ""}
                      {p.sample ? " · sample" : ""}
                    </span>
                  ))
                : "—"}
            </FieldRow>
            <FieldRow
              label="Delivery"
              confidence={worst([conf("city") ?? "sure", conf("deliveryDate") ?? "sure"])}
            >
              {delivery || "—"}
            </FieldRow>
            <FieldRow label="Documents" confidence={conf("documents")}>
              {show("documents")}
            </FieldRow>
            <FieldRow label="Target price" confidence={conf("targetPrice")}>
              {show("targetPrice")}
            </FieldRow>
          </>
        ) : reading.type !== "not_enquiry" ? (
          <>
            <FieldRow label="Company">{reading.supplier?.company || "—"}</FieldRow>
            <FieldRow label="Contact">{reading.supplier?.contact || "—"}</FieldRow>
            <FieldRow label="Email">{reading.supplier?.email || email.fromEmail}</FieldRow>
            <FieldRow label="Phone">{reading.supplier?.phone || "—"}</FieldRow>
            <FieldRow label="City">{reading.supplier?.city || "—"}</FieldRow>
            <FieldRow label="GSTIN">{reading.supplier?.gstin || "—"}</FieldRow>
            <FieldRow label="Ingredients">
              {reading.ingredients.length
                ? `${reading.ingredients.length} · ${reading.ingredients
                    .slice(0, 4)
                    .map((i) => i.name)
                    .join(", ")}${reading.ingredients.length > 4 ? "…" : ""}`
                : "—"}
            </FieldRow>
          </>
        ) : (
          <FieldRow label="From">{email.fromEmail}</FieldRow>
        )}
      </dl>
      {reading.checks.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1 text-xs text-crm-amber">
          {reading.checks.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      )}
      <div className="mt-3">
        <SelectedActions
          key={email.id}
          emailId={email.id}
          acceptLabel={acceptLabel}
          editHref={editHref}
          ackOption={buyer && Boolean(f.email?.value || email.fromEmail)}
          canRead={canRead}
        />
      </div>
    </Card>
  );
}

export default async function PotentialPage({
  searchParams,
}: PageProps<"/admin/enquiries/potential">) {
  const user = await requireUser();
  const params = await searchParams;
  const tab: Tab | undefined =
    params.type === "buyers" ||
    params.type === "suppliers" ||
    params.type === "manufacturers" ||
    params.type === "other"
      ? params.type
      : undefined;
  const editing = params.edit === "1";
  const showAll = params.more === "1";
  const db = await getDb();
  const [{ rows: all }, settings, month, account] = await Promise.all([
    listEmails(db, { tab: "potential", limit: 100 }),
    getSettings(db),
    claudeMonth(db),
    googleConfig() ? sharedAccount(db) : Promise.resolve(undefined),
  ]);
  const read = all.map((e) => ({ e, r: readingOf(e, settings) }));
  const counts = { buyers: 0, suppliers: 0, manufacturers: 0, other: 0 };
  for (const { r } of read) counts[tabOf(r)]++;
  const inTab = tab ? read.filter(({ r }) => tabOf(r) === tab) : read;
  const shown = showAll ? inTab : inTab.slice(0, PAGE);
  const hidden = inTab.length - shown.length;

  const selectedId = typeof params.id === "string" ? params.id : inTab[0]?.e.id;
  const selected = selectedId ? await getEmail(db, selectedId) : undefined;
  if (selected?.unread && typeof params.id === "string") {
    await setEmailState(db, selected.id, { unread: false });
    selected.unread = false;
    const email = selected;
    after(async () => {
      await changeEmailState(await getDb(), email, { unread: false });
    });
  }
  const pageHref = (changes: Record<string, string | undefined>) => {
    const q = new URLSearchParams(
      Object.entries({ type: tab, more: showAll ? "1" : undefined, ...changes }).filter(
        ([, v]) => v,
      ) as [string, string][],
    );
    return `/admin/enquiries/potential${q.size ? `?${q}` : ""}`;
  };
  const configured = claudeConfigured();
  const lastRead = read
    .map(({ e }) => (e.reading.claude?.by === "claude" ? e.reading.claude.readAt : undefined))
    .filter((x): x is string => Boolean(x))
    .sort()
    .pop();

  const header = (
    <>
      <PageHeader
        title="Potential new"
        description="Claude reads every new email, sorts it and fills the details. You accept, fix or skip."
        actions={
          <nav
            aria-label="Enquiry lists"
            className="flex rounded-[11px] bg-[#e9eef5] p-[3px] text-[13.5px] font-semibold"
          >
            <Link
              href="/admin/enquiries"
              className="rounded-[8px] px-3 py-2 text-crm-body hover:no-underline"
            >
              Registered enquiries
            </Link>
            <span
              aria-current="page"
              className="rounded-[8px] bg-canvas px-3 py-2 font-bold text-crm-navy shadow-sm"
            >
              Potential new · {all.length}
            </span>
          </nav>
        }
      />
      <ol
        aria-label="How it works"
        className="grid gap-2 max-sm:hidden sm:grid-cols-2 crm:grid-cols-4"
      >
        {steps.map(([title, sub, claude], i) => (
          <li
            key={title}
            className="flex items-start gap-2.5 rounded-[12px] border border-crm-line bg-canvas px-3 py-2.5"
          >
            <span
              className={cn(
                "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                claude ? "bg-[#FCF1EA] text-[#B4541E]" : "bg-crm-blue-soft text-primary",
              )}
            >
              {i + 1}
            </span>
            <span className="min-w-0">
              <b className="block text-[13.5px] font-semibold text-ink">{title}</b>
              <span className="text-[12.5px] text-crm-muted">{sub}</span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );

  if (!editing) {
    const tabs: [Tab | undefined, string, number][] = [
      [undefined, "All", read.length],
      ["buyers", "Buyers", counts.buyers],
      ["suppliers", "Suppliers", counts.suppliers],
      ["manufacturers", "Manufacturers", counts.manufacturers],
      ["other", "Not an enquiry", counts.other],
    ];
    const rows: PotentialRow[] = shown.map(({ e, r }) => {
      const [typeLabel, typeTone] = typeMeta[r.type];
      return {
        id: e.id,
        title: titleOf(r, e),
        subject: e.subject,
        time: dateTime(e.sentAt),
        attachments: e.attachments.length > 0,
        summary: r.summary,
        typeLabel,
        typeTone,
        readLabel: readLabel(r, e),
        checkedByDefault: r.type !== "not_enquiry",
        selected: e.id === selected?.id,
        href: pageHref({ id: e.id }),
        editHref: pageHref({ id: e.id, edit: "1" }),
      };
    });
    const selectedReading = selected ? readingOf(selected, settings) : undefined;
    return (
      <>
        {header}
        <div className="grid items-start gap-4 crm:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
          <PotentialList
            key={rows.map((r) => r.id).join(",")}
            rows={rows}
            heading={`Read on arrival · ${all.length} new ${all.length === 1 ? "email" : "emails"}`}
            subheading={
              configured
                ? `Read by Claude within a minute of arriving${lastRead ? ` · ${sinceText(lastRead)}` : ""}`
                : "Read by the built-in rules · add the Claude API key in Settings to have Claude read them"
            }
            tabs={
              <nav aria-label="Type" className="flex flex-wrap gap-1">
                {tabs.map(([t, label, n]) => (
                  <Link
                    key={label}
                    href={pageHref({ type: t, more: undefined })}
                    aria-current={tab === t ? "page" : undefined}
                    className={cn(
                      "inline-flex h-[34px] items-center gap-1 rounded-full px-3 text-[13px] font-semibold hover:no-underline",
                      tab === t ? "bg-crm-navy text-white" : "text-crm-body hover:bg-crm-hover",
                    )}
                  >
                    {label} <span className="opacity-75">{n}</span>
                  </Link>
                ))}
              </nav>
            }
            more={
              hidden > 0 ? (
                <Link
                  href={pageHref({ more: "1", id: selected?.id })}
                  scroll={false}
                  className="block border-b border-crm-row px-4 py-3 text-[13px] font-bold text-primary"
                >
                  Show {hidden} more
                </Link>
              ) : undefined
            }
            footnote="Accepting a buyer creates the enquiry with its code (fresh or reference). Accepting a supplier or manufacturer adds it with its ingredients. Nothing is added without a click."
          />
          <div className="flex min-w-0 flex-col gap-4">
            {selected && selectedReading ? (
              selected.enquiryId ? (
                <Card className="p-4 text-sm">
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
                <SelectedPanel
                  email={selected}
                  reading={selectedReading}
                  editHref={pageHref({ id: selected.id, edit: "1" })}
                  canRead={configured}
                />
              )
            ) : (
              <Card className="p-4">
                <EmptyState title="Nothing selected">
                  When Gmail is connected, new emails are read as they arrive. You can also use
                  Capture from email for a .msg or .eml file.
                </EmptyState>
              </Card>
            )}
            <Card className="p-4" aria-labelledby="month-heading">
              <h2 id="month-heading" className="font-display text-[15px] font-bold text-crm-navy">
                This month
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-[10px] border border-crm-line px-3 py-2.5">
                  <b className="block font-display text-xl text-crm-navy">{month.read}</b>
                  <span className="text-xs text-crm-muted">emails read by Claude</span>
                </div>
                <div className="rounded-[10px] border border-crm-line px-3 py-2.5">
                  <b className="block font-display text-xl text-crm-navy">
                    {month.keptPct === undefined ? "—" : `${month.keptPct}%`}
                  </b>
                  <span className="text-xs text-crm-muted">fields kept as Claude read them</span>
                </div>
              </div>
              <Link
                href="/admin/settings#claude"
                className="mt-3 inline-block text-[13px] font-bold text-primary"
              >
                Claude settings →
              </Link>
            </Card>
          </div>
        </div>
      </>
    );
  }

  /* Open and edit: the email itself with the register panel (or supplier capture). */
  const [team, own, thread] = await Promise.all([
    teamMembers(db),
    ownAddresses(db),
    selected ? threadOf(db, selected) : Promise.resolve([]),
  ]);
  const reading = selected ? readingOf(selected, settings) : undefined;
  const kind: SenderKind = reading
    ? reading.type === "supplier" || reading.type === "manufacturer"
      ? reading.type
      : "buyer"
    : selected
      ? kindOf(selected)
      : "buyer";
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
  const compose = composeMode(params.compose);
  const readerHref = (mode?: ComposeMode) =>
    pageHref({ id: selected?.id, edit: "1", compose: mode });

  return (
    <>
      {header}
      <div className="grid gap-5 crm:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <Card className="self-start p-4 max-crm:hidden">
          <Link
            href={pageHref({ id: selected?.id })}
            className="text-sm font-semibold text-primary"
          >
            ← Back to Claude’s reading
          </Link>
          <p className="mt-2 text-[13px] text-crm-muted">
            Check the email and change any field before registering. Fields you keep as read are
            counted in This month.
          </p>
        </Card>

        {selected ? (
          <div className="flex min-w-0 flex-col gap-5">
            <Link
              href={pageHref({ id: selected.id })}
              className="text-sm font-semibold text-primary crm:hidden"
            >
              ← Back to Claude’s reading
            </Link>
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
