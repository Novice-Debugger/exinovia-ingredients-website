import { Bell } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EnquiryCards, EnquiryTable } from "@/components/crm/enquiry-list";
import { Card, EmptyState, PageHeader } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { getDashboard } from "@/lib/crm/dashboard";
import { addDays, todayIso } from "@/lib/crm/dates";
import { listEnquiries, type EnquiryFilter } from "@/lib/crm/enquiries";
import { listQuotations } from "@/lib/crm/quotations";
import { pendingThankYous } from "@/lib/crm/register";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

const longDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${iso}T00:00:00Z`));

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const cards = ["registered", "today", "pending", "overdue"] as const;
type CardId = (typeof cards)[number];

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  await requireUser();
  const params = await searchParams;
  const card: CardId = cards.includes(params.card as CardId) ? (params.card as CardId) : "today";
  const today = todayIso();
  const yesterday = addDays(today, -1);
  const db = await getDb();
  const filter: EnquiryFilter =
    card === "registered" ? { stage: "registered", sort: "created_asc" } : { followUp: card };
  const [d, list, thanks, drafts] = await Promise.all([
    getDashboard(db),
    listEnquiries(db, { ...filter, sort: filter.sort ?? "follow_up", limit: 50 }),
    pendingThankYous(db),
    listQuotations(db, { status: "draft", limit: 20 }),
  ]);
  const p = d.pipeline;
  const potentialNote = [
    plural(p.potential.buyers, "buyer"),
    plural(p.potential.suppliers, "supplier"),
    plural(p.potential.manufacturers, "manufacturer"),
  ].join(", ");

  const pipeline = [
    {
      n: 1,
      label: "Potential New",
      value: p.potential.count,
      note: p.potential.count ? `from scanned email · ${potentialNote}` : "from scanned email",
      className: "bg-crm-amber-soft border-crm-amber-edge",
      href: "/admin/enquiries/potential",
    },
    {
      n: 2,
      label: "New Registered",
      value: p.registered,
      note: "code generated · no RFQ sent yet",
      className: "bg-crm-blue-soft border-primary",
      href: "/admin/enquiries?stage=registered",
    },
    {
      n: 3,
      label: "Sourcing",
      value: p.sourcing.count,
      note: "RFQs out · waiting on suppliers",
      due: p.sourcing.followUpsDue,
      className: "bg-crm-teal-soft border-accent",
      href: "/admin/enquiries?stage=sourcing",
    },
    {
      n: 4,
      label: "Quotes Received",
      value: p.quotesIn,
      note: "supplier prices in · build the quote",
      className: "bg-crm-mint-soft border-crm-mint-edge",
      href: "/admin/enquiries?stage=quotes_in",
    },
    {
      n: 5,
      label: "Quoted to Buyer",
      value: p.quoted.count,
      note: p.quoted.poToConfirm
        ? `waiting on the buyer · ${plural(p.quoted.poToConfirm, "PO")} to confirm`
        : "waiting on the buyer",
      due: p.quoted.followUpsDue,
      className: "bg-crm-purple-soft border-crm-purple-edge",
      href: "/admin/enquiries?stage=quoted",
    },
    {
      n: 6,
      label: "Won",
      value: p.won,
      note: "this month",
      className: "bg-crm-green-soft border-crm-green-edge",
      href: "/admin/enquiries?stage=won",
    },
    {
      n: 7,
      label: "Lost",
      value: p.lost.count,
      note: `this month${p.lost.topReason ? ` · top reason: ${p.lost.topReason.toLowerCase()}` : ""}`,
      className: "bg-crm-grey-soft border-crm-grey-edge",
      href: "/admin/enquiries?stage=lost",
    },
  ];

  const work: Record<
    CardId,
    { title: string; value: number; note: string; edge: string; on: string; listNote: string }
  > = {
    registered: {
      title: "New Registered",
      value: d.work.newRegistered,
      note: "Registered, first RFQ not sent yet",
      edge: "border-l-primary",
      on: "border-primary bg-crm-blue-soft",
      listNote: "Registered enquiries with no request for prices sent yet, oldest first.",
    },
    today: {
      title: "Today's follow-ups",
      value: d.work.today,
      note: `Due today · ${shortDate(today)}`,
      edge: "border-l-accent",
      on: "border-accent bg-crm-blue-soft",
      listNote: `Buyer and supplier follow-ups due today, ${shortDate(today)}.`,
    },
    pending: {
      title: "Pending follow-ups",
      value: d.work.pending,
      note: `Due yesterday · ${shortDate(yesterday)} · not done`,
      edge: "border-l-crm-amber-edge",
      on: "border-crm-amber-edge bg-crm-amber-soft",
      listNote: `Follow-ups that were due yesterday, ${shortDate(yesterday)}, and are still open.`,
    },
    overdue: {
      title: "Overdue",
      value: d.work.overdue,
      note: `Due before ${shortDate(yesterday)} · not done or updated`,
      edge: "border-l-crm-red",
      on: "border-crm-red bg-crm-red-soft",
      listNote: `Follow-ups due before ${shortDate(yesterday)} that nobody has done or moved.`,
    },
  };
  const selected = work[card];
  const todo = [
    drafts.rows.length > 0 && {
      href: "/admin/quotations?status=draft",
      text: `${plural(drafts.rows.length, "draft quotation")} not sent yet`,
    },
    ...thanks.map((t) => ({
      href: `/admin/enquiries/${t.reference}`,
      text: `Thank-you to ${t.to} for ${t.reference} is ready to send`,
    })),
  ].filter((x): x is { href: string; text: string } => Boolean(x));

  return (
    <>
      <PageHeader title="Dashboard" description={longDate(today)} />

      <Card aria-labelledby="pipeline-title" className="flex flex-col gap-3 px-[18px] py-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="pipeline-title" className="font-display text-base font-bold text-crm-navy">
            Enquiry pipeline
          </h2>
          <Link href="/admin/enquiries" className="text-[13px] font-semibold">
            All enquiries →
          </Link>
        </div>
        <p className="-mt-1 text-[12.5px] text-crm-muted">
          Each enquiry is in one stage. It moves on by itself (code generated, first RFQ sent, first
          supplier price in, quote emailed) or by hand from the enquiry page.
        </p>
        <ol className="-mr-[18px] grid auto-cols-[150px] grid-flow-col gap-2 overflow-x-auto pr-[18px] pb-1.5 sm:mr-0 sm:grid-flow-row sm:grid-cols-4 sm:overflow-visible sm:pr-0 sm:pb-0 crm:grid-cols-7">
          {pipeline.map((s) => (
            <li key={s.label} className="flex">
              <Link
                href={s.href}
                className={cn(
                  "flex w-full min-w-0 flex-col gap-1 rounded-[12px] border-t-[3px] px-3 py-3 text-inherit hover:no-underline hover:brightness-[0.98]",
                  s.className,
                )}
              >
                <span className="text-[10.5px] font-bold tracking-[0.1em] text-crm-muted uppercase">
                  Stage {s.n}
                </span>
                <span className="text-[13px] font-bold text-crm-navy">{s.label}</span>
                <b className="font-display text-[26px] leading-none font-extrabold text-crm-navy">
                  {s.value}
                </b>
                <span className="text-xs text-crm-muted">{s.note}</span>
                {s.due ? (
                  <span className="mt-0.5 inline-flex items-center gap-1 self-start rounded-full bg-crm-red-soft px-2 py-0.5 text-[11.5px] font-bold text-crm-red">
                    <Bell aria-hidden="true" className="size-3" />
                    {plural(s.due, "follow-up")}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ol>
      </Card>

      <section aria-labelledby="work-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="work-title" className="font-display text-lg font-bold text-crm-navy">
            Today&apos;s work
          </h2>
          <p className="text-[12.5px] text-crm-muted">Pick a card to see its list below</p>
        </div>
        <nav aria-label="Today's work" className="grid grid-cols-2 gap-3 crm:grid-cols-4">
          {cards.map((id) => {
            const c = work[id];
            const on = id === card;
            return (
              <Link
                key={id}
                href={id === "today" ? "/admin" : `/admin?card=${id}`}
                aria-current={on ? "true" : undefined}
                scroll={false}
                className={cn(
                  "flex min-w-0 flex-col gap-1 rounded-[12px] border border-l-4 border-crm-line bg-canvas px-4 py-3.5 text-inherit hover:no-underline",
                  c.edge,
                  on && cn("border-2 border-l-4", c.on),
                )}
              >
                <span className="text-[13.5px] font-bold text-crm-navy">{c.title}</span>
                <b
                  className={cn(
                    "font-display text-[28px] leading-none font-extrabold",
                    id === "overdue" && c.value > 0 ? "text-crm-red" : "text-crm-navy",
                  )}
                >
                  {c.value}
                </b>
                <span className="text-xs text-crm-muted">{c.note}</span>
              </Link>
            );
          })}
        </nav>

        <Card aria-labelledby="list-title" className="overflow-hidden">
          <div className="px-[18px] pt-4 pb-3">
            <h3 id="list-title" className="font-display text-base font-bold text-crm-navy">
              {selected.title} · {list.total}
            </h3>
            <p className="text-[13px] text-crm-muted">{selected.listNote}</p>
          </div>
          {list.rows.length === 0 ? (
            <EmptyState title="Nothing here">
              {card === "registered"
                ? "Every registered enquiry has had its requests for prices sent."
                : "No follow-ups in this group."}
            </EmptyState>
          ) : (
            <>
              <EnquiryTable rows={list.rows} today={today} className="max-sm:hidden" compact />
              <EnquiryCards rows={list.rows} today={today} className="sm:hidden" />
              {list.total > list.rows.length && (
                <p className="border-t border-crm-row px-[18px] py-3 text-[13px]">
                  <Link
                    href={
                      card === "registered"
                        ? "/admin/enquiries?stage=registered"
                        : `/admin/enquiries?fu=${card}`
                    }
                    className="font-semibold"
                  >
                    See all {list.total} in Enquiries →
                  </Link>
                </p>
              )}
            </>
          )}
        </Card>
      </section>

      {todo.length > 0 && (
        <Card aria-labelledby="to-sort" className="px-[18px] py-3.5">
          <h2 id="to-sort" className="font-display text-base font-bold text-crm-navy">
            To sort
          </h2>
          <ul className="mt-1.5 flex flex-col gap-1 text-[13.5px]">
            {todo.map((t) => (
              <li key={t.text}>
                <Link href={t.href} className="font-semibold text-primary hover:underline">
                  {t.text} →
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
