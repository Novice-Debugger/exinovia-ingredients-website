import { Bell } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Card,
  CardHeader,
  Chip,
  EmptyState,
  FollowUpText,
  mono,
  PageHeader,
  StageChip,
  table,
} from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { getDashboard, nextStep, periods, type Period } from "@/lib/crm/dashboard";
import { dateTime, todayIso } from "@/lib/crm/dates";
import { sourceLabel } from "@/lib/crm/values";
import { cn } from "@/lib/utils";
import { quantityText } from "@/lib/crm/rfq-email";
import { emailCounts } from "@/lib/crm/emails";
import { listQuotations } from "@/lib/crm/quotations";
import { pendingThankYous } from "@/lib/crm/register";

export const metadata: Metadata = { title: "Dashboard" };

const longDate = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  await requireUser();
  const { period: raw } = await searchParams;
  const period: Period = periods.some((p) => p.id === raw) ? (raw as Period) : "week";
  const periodName = periods.find((p) => p.id === period)!.label.toLowerCase();
  const db = await getDb();
  const [d, mail, thanks, quotes] = await Promise.all([
    getDashboard(db, period),
    emailCounts(db),
    pendingThankYous(db),
    listQuotations(db, { status: "draft", limit: 20 }),
  ]);
  const todo = [
    mail.potential > 0 && {
      href: "/admin/enquiries/potential",
      text: `${plural(mail.potential, "potential enquiry")} to register or dismiss`.replace(
        "enquirys",
        "enquiries",
      ),
    },
    quotes.rows.length > 0 && {
      href: "/admin/quotations?status=draft",
      text: `${plural(quotes.rows.length, "draft quotation")} not sent yet`,
    },
    ...thanks.map((t) => ({
      href: `/admin/enquiries/${t.reference}`,
      text: `Thank-you to ${t.to} for ${t.reference} is ready to send`,
    })),
  ].filter((x): x is { href: string; text: string } => Boolean(x));
  const today = todayIso();
  const winRate = d.won.closed ? Math.round((d.won.count / d.won.closed) * 100) : undefined;

  const kpis = [
    {
      label: "New enquiries",
      value: d.newEnquiries.total,
      note: `${d.newEnquiries.website} from the website · ${d.newEnquiries.other} added in the CRM`,
      tone: "text-crm-green",
      href: "/admin/enquiries",
    },
    {
      label: "Waiting on suppliers",
      value: d.waitingOnSuppliers.suppliers,
      note: d.waitingOnSuppliers.olderThan48h
        ? `${plural(d.waitingOnSuppliers.olderThan48h, "RFQ")} older than 48 h`
        : "No RFQ older than 48 h",
      tone: d.waitingOnSuppliers.olderThan48h ? "text-crm-amber" : "text-crm-body",
      href: "/admin/enquiries?waiting=1",
    },
    {
      label: "Quotes to send",
      value: d.quotesToSend,
      note: "Supplier prices received",
      tone: "text-crm-body",
      href: "/admin/enquiries?stage=sourcing",
    },
    {
      label: `Won ${periodName}`,
      value: d.won.count,
      note: d.won.closed ? `of ${d.won.closed} closed · ${winRate}% win rate` : "None closed yet",
      tone: "text-crm-body",
      href: "/admin/enquiries?stage=won",
    },
  ];

  const pipeline = [
    {
      label: "Registered",
      value: d.pipeline.registered,
      note: "code generated",
      className: "bg-crm-blue-soft border-primary",
      href: "/admin/enquiries?stage=registered",
    },
    {
      label: "Sourcing",
      value: d.pipeline.sourcing.count,
      note: `waiting on ${plural(d.pipeline.sourcing.waitingSuppliers, "supplier")}`,
      due: d.pipeline.sourcing.followUpsDue,
      className: "bg-crm-teal-soft border-accent",
      href: "/admin/enquiries?stage=sourcing",
    },
    {
      label: "Quoted to buyer",
      value: d.pipeline.quoted.count,
      note: d.pipeline.quoted.poToConfirm
        ? `${plural(d.pipeline.quoted.poToConfirm, "PO")} to confirm`
        : `waiting on ${plural(d.pipeline.quoted.waitingBuyers, "buyer")}`,
      due: d.pipeline.quoted.followUpsDue,
      className: "bg-crm-amber-soft border-crm-amber-edge",
      href: "/admin/enquiries?stage=quoted",
    },
    {
      label: "Won",
      value: d.pipeline.won,
      note: periodName,
      className: "bg-crm-green-soft border-crm-green-edge",
      href: "/admin/enquiries?stage=won",
    },
    {
      label: "Lost",
      value: d.pipeline.lost.count,
      note: `${periodName}${d.pipeline.lost.topReason ? ` · top reason: ${d.pipeline.lost.topReason.toLowerCase()}` : ""}`,
      className: "bg-crm-grey-soft border-crm-grey-edge",
      href: "/admin/enquiries?stage=lost",
    },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`${longDate()} · what needs your attention today`}
        actions={
          <nav aria-label="Period" className="flex gap-1.5 text-[13px] font-semibold">
            {periods.map((p) => (
              <Link
                key={p.id}
                href={p.id === "week" ? "/admin" : `/admin?period=${p.id}`}
                aria-current={p.id === period ? "true" : undefined}
                className={cn(
                  "rounded-[8px] px-3 py-[7px] hover:no-underline",
                  p.id === period
                    ? "bg-primary text-white"
                    : "border border-crm-line bg-canvas text-crm-body hover:bg-crm-hover",
                )}
              >
                {p.label}
              </Link>
            ))}
          </nav>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 crm:grid-cols-4">
        {kpis.map((k) => (
          <Link
            key={k.label}
            href={k.href}
            className="flex flex-col gap-1.5 rounded-[14px] border border-crm-line bg-canvas px-[18px] py-4 text-inherit hover:border-crm-outline hover:no-underline"
          >
            <span className="text-[12.5px] font-semibold text-crm-muted">{k.label}</span>
            <b className="font-display text-[30px] leading-none font-extrabold text-crm-navy">
              {k.value}
            </b>
            <span className={cn("text-[12.5px]", k.tone)}>{k.note}</span>
          </Link>
        ))}
      </div>

      <Card aria-labelledby="pipeline-title" className="flex flex-col gap-3 px-[18px] py-4">
        <div className="flex items-center justify-between">
          <h2 id="pipeline-title" className="font-display text-base font-bold text-crm-navy">
            Enquiry pipeline
          </h2>
          <Link href="/admin/enquiries?view=board" className="text-[13px] font-semibold">
            Open board →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 crm:grid-cols-5">
          {pipeline.map((p) => (
            <Link
              key={p.label}
              href={p.href}
              className={cn(
                "flex min-w-0 flex-col gap-1 rounded-[12px] border-t-[3px] px-3.5 py-3 text-inherit hover:no-underline hover:brightness-[0.98]",
                p.className,
              )}
            >
              <span className="text-[13px] font-bold text-crm-body">{p.label}</span>
              <b className="font-display text-[26px] leading-none font-extrabold text-crm-navy">
                {p.value}
              </b>
              <span className="text-xs font-semibold text-crm-muted">{p.note}</span>
              {p.due ? (
                <Chip tone="red" className="mt-0.5 self-start text-[11.5px]">
                  <Bell aria-hidden="true" className="size-3" />
                  {plural(p.due, "follow-up")} due
                </Chip>
              ) : null}
            </Link>
          ))}
        </div>
      </Card>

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

      <div className="flex flex-wrap items-start gap-5">
        <Card aria-labelledby="needs-action" className="min-w-0 flex-[999_1_520px] overflow-hidden">
          <CardHeader
            id="needs-action"
            title="Needs action"
            action={
              <Link href="/admin/enquiries" className="text-[13px] font-semibold">
                All enquiries →
              </Link>
            }
          />
          {d.needsAction.length === 0 ? (
            <EmptyState title="Nothing waiting">
              New enquiries from the website appear here.
            </EmptyState>
          ) : (
            <div className={table.wrap}>
              <table className={cn(table.table, "min-w-[620px]")}>
                <thead>
                  <tr className={table.headRow}>
                    <th className={table.th}>Reference</th>
                    <th className={table.th}>Customer</th>
                    <th className={table.th}>Ingredients</th>
                    <th className={table.th}>Stage</th>
                    <th className={table.th}>Next step</th>
                  </tr>
                </thead>
                <tbody>
                  {d.needsAction.map((e) => {
                    const step = nextStep(e, today);
                    return (
                      <tr key={e.id} className={table.row}>
                        <td className={cn(table.td, "whitespace-nowrap")}>
                          <Link href={`/admin/enquiries/${e.reference}`} className={mono}>
                            {e.reference}
                          </Link>
                        </td>
                        <td className={table.td}>
                          <b className="font-semibold">
                            {e.customer.name || e.customer.organisation || "Unnamed"}
                          </b>
                          <br />
                          <span className="text-[12.5px] text-crm-muted">
                            {sourceLabel(e.source)}
                            {e.type === "reference" ? " · reference" : ""}
                          </span>
                        </td>
                        <td className={table.td}>
                          {e.products[0] ? (
                            <>
                              {e.products[0].name}
                              {e.products[0].quantity !== undefined &&
                                ` · ${quantityText(e.products[0].quantity, e.products[0].unit)}`}
                              {e.products.length > 1 && (
                                <>
                                  <br />
                                  <span className="text-[12.5px] text-crm-muted">
                                    + {plural(e.products.length - 1, "more product")}
                                  </span>
                                </>
                              )}
                            </>
                          ) : (
                            <span className="text-crm-muted">Not added yet</span>
                          )}
                        </td>
                        <td className={table.td}>
                          <StageChip stage={e.stage} />
                        </td>
                        <td
                          className={cn(
                            table.td,
                            step.tone === "success" && "font-semibold text-crm-green",
                            step.tone === "danger" && "font-semibold text-crm-red",
                            step.tone === "neutral" && "text-crm-body",
                          )}
                        >
                          {step.text}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <Card id="follow-ups" aria-labelledby="follow-ups-title" className="scroll-mt-24">
            <CardHeader id="follow-ups-title" title="Follow-ups" className="pb-1" />
            <p className="px-[18px] pb-2 text-[12.5px] text-crm-muted">
              Each follow-up belongs to the buyer or to one supplier. It clears itself when that
              party replies.
            </p>
            {d.followUps.length === 0 ? (
              <EmptyState title="No follow-ups set" />
            ) : (
              <ul className="px-[18px] pb-2">
                {d.followUps.map((f) => (
                  <li
                    key={`${f.reference}-${f.side}-${f.on}`}
                    className="border-t border-crm-row py-3 first:border-t-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/enquiries/${f.reference}`}
                          className={cn(mono, "text-xs")}
                        >
                          {f.reference}
                        </Link>
                        <p className="text-[13px] font-bold text-ink">
                          {f.side === "buyer" ? "Buyer side" : "Supplier side"} ·{" "}
                          {f.side === "supplier" && f.count > 1
                            ? plural(f.count, "supplier")
                            : f.who}
                        </p>
                        <p className="text-[12.5px] text-crm-muted">
                          {[f.product, f.reason].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-crm-grey-soft px-2 py-0.5 text-xs">
                        <FollowUpText on={f.on} />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card aria-labelledby="replies-title">
            <CardHeader id="replies-title" title="Supplier replies" />
            {d.replies.length === 0 ? (
              <EmptyState title="No replies recorded yet">
                Prices you record on an enquiry show here.
              </EmptyState>
            ) : (
              <ul className="px-[18px] pb-3">
                {d.replies.map((r) => (
                  <li
                    key={`${r.reference}-${r.at.toISOString()}`}
                    className="flex gap-3 border-t border-crm-row py-3 first:border-t-0"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-crm-teal-soft text-[11px] font-bold text-crm-teal">
                      {r.supplierName.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 text-[12.5px]">
                      <p className="text-[13px] font-bold text-ink">
                        {r.supplierName}
                        {r.city ? ` · ${r.city}` : ""}
                      </p>
                      <p className="text-crm-body">
                        <Link href={`/admin/enquiries/${r.reference}`}>{r.reference}</Link> ·{" "}
                        {r.note}
                      </p>
                      <p className="text-crm-muted">{dateTime(r.at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
