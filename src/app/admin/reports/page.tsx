import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Download } from "lucide-react";
import { btn, Card, CardHeader, EmptyState, field, PageHeader, table } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { shortDate } from "@/lib/crm/dates";
import { formatInr } from "@/lib/crm/quotation-math";
import { durationText, getReport, periodChoices, reportPeriod } from "@/lib/crm/reports";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports" };

const monthName = (ym: string) =>
  new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");

export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const user = await requireUser();
  const params = await searchParams;
  const { choice, period } = reportPeriod(params);
  const r = await getReport(await getDb(), period);
  const owner = user.role === "owner";
  const exportHref = (name: string) =>
    `/api/admin/reports/export?table=${name}&period=custom&from=${period.from}&to=${period.to}`;
  const s = r.summary;

  return (
    <>
      <PageHeader
        title="Reports"
        description={`${shortDate(period.from)} to ${shortDate(period.to)}. Deleted enquiries are left out.`}
        actions={
          <a href={exportHref("all")} className={cn(btn.base, btn.outline, btn.small)}>
            <Download className="size-4" aria-hidden />
            Download all (CSV)
          </a>
        }
      />

      <Card className="p-[18px]" aria-label="Period">
        <form className="flex flex-wrap items-end gap-3" method="get">
          <label className="min-w-[180px]">
            <span className={field.label}>Period</span>
            <select name="period" defaultValue={choice} className={field.input}>
              {periodChoices.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={field.label}>From (custom)</span>
            <input type="date" name="from" defaultValue={period.from} className={field.input} />
          </label>
          <label>
            <span className={field.label}>To (custom)</span>
            <input type="date" name="to" defaultValue={period.to} className={field.input} />
          </label>
          <button type="submit" className={cn(btn.base, btn.primary)}>
            Show
          </button>
        </form>
      </Card>

      <section aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="sr-only">
          Summary
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Tile label="Enquiries received" value={s.received}>
            {s.fresh} direct · {s.reference} through partners
          </Tile>
          <Tile label="Quotations sent" value={s.quotesSent}>
            {formatInr(s.quotedValue)} before GST
          </Tile>
          <Tile label="Won" value={s.won}>
            {formatInr(s.wonValue)} order value
          </Tile>
          <Tile label="Win rate" value={s.winRate === undefined ? "–" : `${s.winRate}%`}>
            {s.won} won · {s.lost} lost (closed in period)
          </Tile>
          {owner && (
            <Tile
              label="Margin on won orders"
              value={s.margin === undefined ? "–" : formatInr(s.margin)}
            >
              {s.marginPct === undefined
                ? "Needs accepted quotations with INR costs"
                : `${s.marginPct}% of sales, INR lines only`}
            </Tile>
          )}
          <Tile label="Open now" value={s.openNow}>
            Not yet won or lost, any date
          </Tile>
          <Tile
            label="Overdue follow-ups now"
            value={r.followUps.buyerOverdue + r.followUps.supplierOverdue}
          >
            {r.followUps.buyerOverdue} buyer · {r.followUps.supplierOverdue} supplier
          </Tile>
          <Tile label="Suppliers chased" value={r.followUps.chased}>
            {r.followUps.noReply} marked no reply
          </Tile>
        </div>
      </section>

      <div className="grid gap-4 crm:grid-cols-2">
        <ChartCard
          id="funnel"
          title="Pipeline conversion"
          hint="Enquiries received in the period, by the furthest stage they reached."
          rows={r.funnel.map((f, i) => ({
            label: f.stage,
            value: f.count,
            note: i === 0 ? "all received" : `${pct(f.count, r.funnel[0]?.count ?? 0)} of received`,
          }))}
          columns={["Stage", "Enquiries", "Of received"]}
        />
        <ChartCard
          id="lost"
          title="Why enquiries were lost"
          hint="Reasons recorded when an enquiry closed as lost in the period."
          rows={r.lostReasons.map((l) => ({ label: l.reason, value: l.count }))}
          columns={["Reason", "Enquiries"]}
          empty="No enquiries lost in this period."
          download={exportHref("lost")}
        />
        <ChartCard
          id="sources"
          title="Where enquiries came from"
          hint="Enquiries received in the period, by source, with how many are won so far."
          rows={r.sources.map((x) => ({
            label: x.label,
            value: x.count,
            note: `${x.won} won`,
          }))}
          columns={["Source", "Enquiries", "Won"]}
          empty="No enquiries in this period."
          download={exportHref("sources")}
        />
        <TrendCard trend={r.trend} download={exportHref("trend")} />
      </div>

      <Card aria-labelledby="timings-heading">
        <CardHeader id="timings-heading" title="How quickly we respond" />
        <p className="-mt-2 px-[18px] text-sm text-crm-muted">
          Middle value (median) for enquiries received in the period. Half were faster, half slower.
        </p>
        <div className="grid gap-3 p-[18px] sm:grid-cols-2 crm:grid-cols-5">
          {r.timings.map((t) => (
            <div key={t.label} className="rounded-[12px] border border-crm-line p-3.5">
              <p className="text-[12.5px] font-semibold text-crm-body">{t.label}</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-crm-navy">
                {durationText(t.medianHours)}
              </p>
              <p className="mt-1 text-xs text-crm-muted">
                {t.hint} · {t.count} {t.count === 1 ? "case" : "cases"}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <DataTable
        id="suppliers"
        title="Supplier performance"
        hint="Requests for prices sent in the period. Reply rate and speed help decide who to ask first."
        download={exportHref("suppliers")}
        head={[
          "Supplier",
          "RFQs sent",
          "Replied",
          "Reply rate",
          "Median reply",
          "Prices",
          "Chosen",
          "Won lines",
        ]}
        rows={r.suppliers.map((x) => [
          x.name,
          x.asked,
          x.replied,
          pct(x.replied, x.asked),
          durationText(x.medianReplyHours),
          x.prices,
          x.chosen,
          x.wonLines,
        ])}
        empty="No requests for prices sent in this period."
      />

      <div className="grid gap-4 crm:grid-cols-2">
        <DataTable
          id="ingredients"
          title="Ingredients asked for"
          hint="Most requested in the period, with total quantity and outcome by product line."
          download={exportHref("ingredients")}
          head={["Ingredient", "Enquiries", "Total kg", "Won", "Lost"]}
          rows={r.ingredients.map((x) => [
            x.name,
            x.enquiries,
            x.kg.toLocaleString("en-IN"),
            x.won,
            x.lost,
          ])}
          empty="No enquiries in this period."
        />
        <DataTable
          id="buyers"
          title="Top buyers"
          hint="By enquiries in the period. Order value counts won enquiries."
          download={exportHref("buyers")}
          head={["Buyer", "Enquiries", "Won", "Order value"]}
          rows={r.buyers.map((x) => [x.name, x.enquiries, x.won, formatInr(x.value)])}
          empty="No enquiries in this period."
        />
        <DataTable
          id="referrers"
          title="Referral partners"
          hint="Reference enquiries in the period, by the partner who sent them."
          download={exportHref("referrers")}
          head={["Referral partner", "Enquiries", "Won", "Order value"]}
          rows={r.referrers.map((x) => [x.name, x.enquiries, x.won, formatInr(x.value)])}
          empty="No reference enquiries in this period."
        />
        <DataTable
          id="team"
          title="Team"
          hint="Enquiries received in the period, by owner. Overdue counts all open work today."
          download={exportHref("team")}
          head={["Owner", "Enquiries", "Quoted", "Won", "Lost", "Overdue now"]}
          rows={r.team.map((x) => [x.name, x.owned, x.quoted, x.won, x.lost, x.overdue])}
          empty="No enquiries in this period."
        />
      </div>
    </>
  );
}

function Tile({
  label,
  value,
  children,
}: {
  label: string;
  value: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Card as="div" className="p-4">
      <p className="text-[12.5px] font-semibold text-crm-body">{label}</p>
      <p className="mt-1 font-display text-[26px] leading-tight font-extrabold text-crm-navy">
        {value}
      </p>
      {children && <p className="mt-1 text-xs text-crm-muted">{children}</p>}
    </Card>
  );
}

interface BarRow {
  label: string;
  value: number;
  note?: string;
}

/** A single-series horizontal bar chart (one hue), with the exact values beside each bar and a table view. */
function ChartCard({
  id,
  title,
  hint,
  rows,
  columns,
  empty = "Nothing to show yet.",
  download,
}: {
  id: string;
  title: string;
  hint: string;
  rows: BarRow[];
  columns: string[];
  empty?: string;
  download?: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  return (
    <Card aria-labelledby={`${id}-heading`} className="min-w-0">
      <CardHeader
        id={`${id}-heading`}
        title={title}
        action={download && <CsvLink href={download} />}
      />
      <p className="-mt-2 px-[18px] text-sm text-crm-muted">{hint}</p>
      {total === 0 ? (
        <EmptyState title={empty} />
      ) : (
        <>
          <ul className="flex flex-col gap-2 p-[18px]" aria-label={title}>
            {rows.map((r) => (
              <li
                key={r.label}
                tabIndex={0}
                className="group relative grid grid-cols-[minmax(90px,38%)_1fr_auto] items-center gap-3 rounded-md text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="truncate text-crm-body" title={r.label}>
                  {r.label}
                </span>
                <span className="h-4 rounded-r-[4px] bg-crm-head" aria-hidden>
                  <span
                    className="block h-full rounded-r-[4px] bg-primary group-hover:bg-crm-navy group-focus-visible:bg-crm-navy"
                    style={{ width: `${Math.max(r.value ? 2 : 0, (r.value / max) * 100)}%` }}
                  />
                </span>
                <span className="min-w-8 text-right font-bold text-crm-navy tabular-nums">
                  {r.value}
                </span>
                <span
                  role="tooltip"
                  className="pointer-events-none absolute right-0 bottom-full z-10 mb-1 hidden rounded-md bg-crm-navy px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow group-hover:block group-focus-visible:block"
                >
                  {r.label}: {r.value}
                  {r.note ? ` · ${r.note}` : ""}
                </span>
              </li>
            ))}
          </ul>
          <TableView
            head={columns}
            rows={rows.map((r) => [
              r.label,
              r.value,
              ...(columns.length > 2 ? [r.note ?? ""] : []),
            ])}
          />
        </>
      )}
    </Card>
  );
}

/** Enquiries received each month for the last 12 months (one series), with won and lost in the table. */
function TrendCard({
  trend,
  download,
}: {
  trend: { month: string; received: number; won: number; lost: number }[];
  download: string;
}) {
  const max = Math.max(1, ...trend.map((t) => t.received));
  return (
    <Card aria-labelledby="trend-heading" className="min-w-0">
      <CardHeader
        id="trend-heading"
        title="Enquiries each month"
        action={<CsvLink href={download} />}
      />
      <p className="-mt-2 px-[18px] text-sm text-crm-muted">
        Last 12 months to the end of the period. Hover or tab to a month for won and lost.
      </p>
      <div className="px-[18px] pt-4 pb-2">
        <div
          className="flex h-40 items-end gap-[2px] border-b border-crm-line"
          role="list"
          aria-label="Enquiries received each month"
        >
          {trend.map((t) => (
            <div
              key={t.month}
              role="listitem"
              tabIndex={0}
              aria-label={`${monthName(t.month)} ${t.month.slice(0, 4)}: ${t.received} received, ${t.won} won, ${t.lost} lost`}
              className="group relative flex h-full flex-1 items-end justify-center outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span
                className="block w-full max-w-7 rounded-t-[4px] bg-primary group-hover:bg-crm-navy group-focus-visible:bg-crm-navy"
                style={{ height: `${t.received ? Math.max(2, (t.received / max) * 100) : 0}%` }}
              />
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md bg-crm-navy px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow group-hover:block group-focus-visible:block"
              >
                {monthName(t.month)} {t.month.slice(0, 4)}: {t.received} received · {t.won} won ·{" "}
                {t.lost} lost
              </span>
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-[2px] text-center text-[11px] text-crm-muted" aria-hidden>
          {trend.map((t) => (
            <span key={t.month} className="flex-1 truncate">
              {monthName(t.month)}
            </span>
          ))}
        </div>
      </div>
      <TableView
        head={["Month", "Received", "Won", "Lost"]}
        rows={trend.map((t) => [
          `${monthName(t.month)} ${t.month.slice(0, 4)}`,
          t.received,
          t.won,
          t.lost,
        ])}
      />
    </Card>
  );
}

function TableView({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="border-t border-crm-row">
      <summary className="cursor-pointer px-[18px] py-2.5 text-[13px] font-semibold text-primary">
        Show as table
      </summary>
      <SimpleTable head={head} rows={rows} />
    </details>
  );
}

function SimpleTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className={table.wrap}>
      <table className={table.table}>
        <thead>
          <tr className={table.headRow}>
            {head.map((h, i) => (
              <th key={h} scope="col" className={cn(table.th, i > 0 && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className={table.row}>
              {row.map((c, i) =>
                i === 0 ? (
                  <th
                    key={i}
                    scope="row"
                    className={cn(table.td, "text-left font-semibold text-crm-navy")}
                  >
                    {c}
                  </th>
                ) : (
                  <td key={i} className={cn(table.td, "text-right tabular-nums")}>
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DataTable({
  id,
  title,
  hint,
  head,
  rows,
  empty,
  download,
}: {
  id: string;
  title: string;
  hint: string;
  head: string[];
  rows: (string | number)[][];
  empty: string;
  download: string;
}) {
  return (
    <Card aria-labelledby={`${id}-heading`} className="min-w-0">
      <CardHeader
        id={`${id}-heading`}
        title={title}
        action={rows.length > 0 && <CsvLink href={download} />}
      />
      <p className="-mt-2 px-[18px] pb-3 text-sm text-crm-muted">{hint}</p>
      {rows.length ? <SimpleTable head={head} rows={rows} /> : <EmptyState title={empty} />}
    </Card>
  );
}

function CsvLink({ href }: { href: string }) {
  return (
    <a href={href} className={cn(btn.base, btn.quiet, btn.small)}>
      <Download className="size-4" aria-hidden />
      CSV
    </a>
  );
}
