import type { Metadata } from "next";
import Link from "next/link";
import { EmailMessage, readTerms } from "@/components/crm/email-view";
import { RegisterPanel } from "@/components/crm/register-panel";
import { ButtonLink, Card, Chip, EmptyState, PageHeader } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { catalogLookup } from "@/lib/crm/catalog";
import { dateTime } from "@/lib/crm/dates";
import { getEmail, listEmails, ownAddresses, type CrmEmail } from "@/lib/crm/emails";
import { teamMembers } from "@/lib/crm/enquiries";
import { registerDefaults } from "@/lib/crm/register-defaults";
import { getSettings } from "@/lib/crm/settings";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Potential enquiries" };

const steps = [
  "1 · Email scanned",
  "2 · Potential enquiry",
  "3 · Mark fresh or reference",
  "4 · Registered · code generated",
];

const isForwarded = (e: CrmEmail) => Boolean(e.reading.forward?.forwarded);

export default async function PotentialPage({
  searchParams,
}: PageProps<"/admin/enquiries/potential">) {
  const user = await requireUser();
  const params = await searchParams;
  const kind = params.kind === "direct" || params.kind === "forwarded" ? params.kind : "all";
  const db = await getDb();
  const { rows, total } = await listEmails(db, { tab: "potential", limit: 100 });
  const shown = rows.filter((e) =>
    kind === "all" ? true : kind === "forwarded" ? isForwarded(e) : !isForwarded(e),
  );
  const selectedId = typeof params.id === "string" ? params.id : shown[0]?.id;
  const selected = selectedId ? await getEmail(db, selectedId) : undefined;
  const [settings, team, own] = await Promise.all([
    getSettings(db),
    teamMembers(db),
    ownAddresses(db),
  ]);
  const defaults =
    selected && !selected.enquiryId
      ? await registerDefaults(db, selected, settings, catalogLookup(), own)
      : undefined;
  const forwardedCount = rows.filter(isForwarded).length;
  const hasChoice = typeof params.id === "string";

  return (
    <>
      <PageHeader
        title="Potential enquiries"
        description="Emails that look like enquiries. They have no enquiry code yet: mark each one fresh or reference to register it."
        actions={
          <nav
            aria-label="View"
            className="flex rounded-[10px] bg-[#e9eef5] p-1 text-[13px] font-semibold"
          >
            <span
              aria-current="page"
              className="rounded-[8px] bg-canvas px-3.5 py-1.5 text-crm-navy shadow-sm"
            >
              Potential · {total}
            </span>
            <Link
              href="/admin/enquiries"
              className="rounded-[8px] px-3.5 py-1.5 text-crm-body hover:no-underline"
            >
              All enquiries
            </Link>
          </nav>
        }
      />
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
          <div className="flex items-center justify-between gap-2 px-4 pt-4">
            <h2 id="found-heading" className="font-display text-[15px] font-bold text-crm-navy">
              Found in email · {total}
            </h2>
            <ButtonLink href="/admin/capture" tone="quiet" small>
              Capture email
            </ButtonLink>
          </div>
          <nav aria-label="Filter" className="flex flex-wrap gap-1.5 px-4 py-3">
            {(
              [
                ["all", `All · ${rows.length}`],
                ["direct", `Direct · ${rows.length - forwardedCount}`],
                ["forwarded", `Forwarded · ${forwardedCount}`],
              ] as const
            ).map(([k, label]) => (
              <Link
                key={k}
                href={
                  k === "all"
                    ? "/admin/enquiries/potential"
                    : `/admin/enquiries/potential?kind=${k}`
                }
                aria-current={kind === k ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1 text-[13px] font-semibold hover:no-underline",
                  kind === k
                    ? "border-crm-navy bg-crm-navy text-white"
                    : "border-crm-line text-crm-body",
                )}
              >
                {label}
              </Link>
            ))}
          </nav>
          {shown.length === 0 ? (
            <EmptyState title="Nothing to sort">
              New emails that read like enquiries appear here. You can also{" "}
              <Link href="/admin/capture" className="text-primary underline">
                capture an email
              </Link>
              .
            </EmptyState>
          ) : (
            <ul className="border-t border-crm-row">
              {shown.map((e) => {
                const forwarded = isForwarded(e);
                const active = e.id === selected?.id;
                return (
                  <li key={e.id}>
                    <Link
                      href={`/admin/enquiries/potential?${kind !== "all" ? `kind=${kind}&` : ""}id=${e.id}`}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "block border-b border-l-[3px] border-crm-row border-l-transparent px-4 py-3 hover:bg-crm-hover hover:no-underline",
                        active && "border-l-primary bg-crm-blue-soft/50",
                      )}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <b className="truncate text-[13.5px] text-ink">
                          {e.reading.contact?.name || e.fromName || e.fromEmail}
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
                        <Chip tone={forwarded ? "amber" : "teal"}>
                          {forwarded ? "Forwarded by a business" : "Direct from customer"}
                        </Chip>
                        <span className="text-xs text-crm-muted">
                          Not registered · {e.reading.enquiry?.likelihood ?? "low"}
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
              <Link
                href="/admin/enquiries/potential"
                className="text-sm font-semibold text-primary crm:hidden"
              >
                ← All potential enquiries
              </Link>
            )}
            <Card className="p-[18px]">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-display text-lg font-bold break-words text-crm-navy">
                  {selected.subject || "(no subject)"}
                </h2>
                {isForwarded(selected) && <Chip tone="amber">Forwarded</Chip>}
              </div>
              <EmailMessage email={selected} terms={readTerms(selected)} />
              <p className="mt-3 text-xs text-crm-muted">
                Highlighted words were read into the register panel. Check them before registering.
              </p>
            </Card>
            {defaults ? (
              <Card className="p-[18px]" aria-labelledby="register-heading">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2
                    id="register-heading"
                    className="font-display text-base font-bold text-crm-navy"
                  >
                    Register this enquiry
                  </h2>
                  <Chip tone="amber">Auto-filled · check</Chip>
                </div>
                <RegisterPanel defaults={defaults} team={team} ownerId={user.id} />
              </Card>
            ) : (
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
            )}
          </div>
        ) : (
          <Card className="self-start">
            <EmptyState title="No potential enquiries">
              When Gmail is connected, new emails are read every two minutes. Meanwhile, use Capture
              from email for a .msg or .eml file.
            </EmptyState>
          </Card>
        )}
      </div>
    </>
  );
}
