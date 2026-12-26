import {
  FileText,
  Mail,
  MessageCircle,
  NotebookPen,
  Pencil,
  Phone,
  PhoneCall,
  Settings2,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { addDays, shortDate, todayIso } from "@/lib/crm/dates";
import type { EnquirySummary, LastNote } from "@/lib/crm/enquiries";
import { quantityText } from "@/lib/crm/rfq-email";
import { sourceLabel, stageLabel, stages } from "@/lib/crm/values";
import { cn } from "@/lib/utils";
import { ColumnMenu, type ColumnMenuProps } from "./column-menu";
import { RowMenu } from "./enquiry-row-menu";
import { HoverCard } from "./floating";
import { mono, stageTone, table, toneClass } from "./ui";

/**
 * The enquiry list as a table (desktop) or cards (tablet and mobile), shared by the Enquiries page
 * and the dashboard. Hover or focus the buyer, the +n product badge or the last note for detail.
 */

export const listColumns = [
  { id: "buyer", label: "Buyer" },
  { id: "poc", label: "POC" },
  { id: "product", label: "Product" },
  { id: "source", label: "Source" },
  { id: "created", label: "Created" },
  { id: "stage", label: "Stage" },
  { id: "followUp", label: "Follow-up" },
  { id: "note", label: "Last conversation note" },
] as const;
export type ListColumn = (typeof listColumns)[number]["id"];

type MenuConfig = Pick<ColumnMenuProps, "column" | "kind" | "search" | "sortLabels">;
const az: [string, string] = ["A to Z", "Z to A"];
/** What each column header menu offers. */
const columnMenus: Record<ListColumn | "reference", MenuConfig> = {
  reference: {
    column: "reference",
    kind: "text",
    search: "reference",
    sortLabels: ["Lowest first", "Highest first"],
  },
  buyer: { column: "buyer", kind: "text", search: "buyer", sortLabels: az },
  poc: { column: "poc", kind: "text", search: "poc", sortLabels: az },
  product: { column: "product", kind: "text", search: "product", sortLabels: az },
  source: { column: "source", kind: "text", search: "source", sortLabels: az },
  created: { column: "created", kind: "date", sortLabels: ["Oldest first", "Newest first"] },
  stage: {
    column: "stage",
    kind: "stage",
    sortLabels: ["Pipeline order", "Reverse pipeline order"],
  },
  followUp: { column: "followUp", kind: "date", sortLabels: ["Earliest first", "Latest first"] },
  note: {
    column: "note",
    kind: "text",
    search: "note",
    sortLabels: ["Oldest activity first", "Latest activity first"],
  },
};

const compactColumns: ListColumn[] = ["buyer", "product", "stage", "followUp", "note"];

const buyerName = (e: EnquirySummary) =>
  e.customer.organisation || e.customer.name || "Individual · no company";
const poc = (e: EnquirySummary) =>
  e.customer.organisation && e.customer.name ? e.customer.name : e.customer.name || "–";
const productLine = (p: EnquirySummary["products"][number]) =>
  [p.name, quantityText(p.quantity, p.unit)].filter(Boolean).join(" · ");

/** The enquiry's next follow-up: the buyer's or the earliest supplier's. */
export function nextFollowUp(e: EnquirySummary): string | undefined {
  const dates = [e.buyerFollowUpOn, e.supplierFollowUpOn].filter(Boolean) as string[];
  return dates.sort()[0];
}

function followUpState(e: EnquirySummary, today: string) {
  if (e.stage === "quoted" && e.buyerSteps.includes("po_received"))
    return { text: "PO received", className: "font-bold text-crm-green" };
  if (e.stage === "won" || e.stage === "lost") return { text: "–", className: "text-crm-muted" };
  const on = nextFollowUp(e);
  if (!on) return { text: "Not set", className: "text-crm-muted" };
  if (on === today) return { text: "Today · due today", className: "font-bold text-crm-teal" };
  if (on === addDays(today, -1))
    return { text: `${shortDate(on)} · pending`, className: "font-bold text-crm-amber" };
  if (on < today)
    return { text: `${shortDate(on)} · overdue`, className: "font-bold text-crm-red" };
  return { text: shortDate(on), className: "text-crm-body" };
}

const createdText = (e: EnquirySummary, today: string) => {
  const day = todayIso(e.createdAt);
  return day === today ? "Today" : shortDate(day);
};

export function noteTime(at: Date, today = todayIso()) {
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(at);
  const day = todayIso(at);
  return `${day === today ? "Today" : shortDate(day)} ${time}`;
}

const kindLabel: Record<LastNote["kind"], string> = {
  email_in: "Email in",
  email_out: "Email out",
  call: "Call",
  note: "Note",
  system: "System",
};

function KindIcon({ kind }: { kind: LastNote["kind"] }) {
  const Icon =
    kind === "call"
      ? PhoneCall
      : kind === "note"
        ? NotebookPen
        : kind === "system"
          ? Settings2
          : Mail;
  return <Icon aria-hidden="true" className="inline size-3.5 shrink-0" />;
}

function BuyerCell({ e }: { e: EnquirySummary }) {
  return (
    <HoverCard
      trigger={
        <span className="inline-flex max-w-full items-baseline gap-1">
          <b
            className={cn(
              "truncate font-semibold text-ink",
              !e.customer.organisation && !e.customer.name && "font-normal text-crm-muted italic",
            )}
          >
            {buyerName(e)}
          </b>
          {e.repeatNo > 1 && (
            <span className="shrink-0 text-[12px] font-bold text-crm-amber">(R-{e.repeatNo})</span>
          )}
        </span>
      }
    >
      <b className="block text-[13px] text-ink">{buyerName(e)}</b>
      {e.customer.name && e.customer.organisation && <span>{e.customer.name}</span>}
      {e.customer.email && <span className="block break-all">{e.customer.email}</span>}
      {e.customer.phone && <span className="block">{e.customer.phone}</span>}
      {e.repeatNo > 1 ? (
        <span className="mt-1 block font-semibold text-crm-amber">
          R-{e.repeatNo} · repeat buyer, enquiry no. {e.repeatNo} from them
        </span>
      ) : (
        <span className="mt-1 block text-crm-muted">First enquiry from this buyer</span>
      )}
    </HoverCard>
  );
}

function ProductCell({ e }: { e: EnquirySummary }) {
  const first = e.products[0];
  if (!first) return <span className="text-crm-muted">Not added yet</span>;
  return (
    <span className="inline-flex max-w-full items-baseline gap-1.5">
      <span className="truncate">
        {first.name}
        {first.quantity !== undefined && (
          <span className="ml-1 text-[12.5px] text-crm-muted">
            {quantityText(first.quantity, first.unit)}
          </span>
        )}
      </span>
      {e.products.length > 1 && (
        <HoverCard
          trigger={
            <span className="rounded-full bg-crm-grey-soft px-1.5 text-[11.5px] font-bold text-crm-body">
              +{e.products.length - 1}
              <span className="sr-only"> more products</span>
            </span>
          }
        >
          <span className="mb-1 block text-[11px] font-bold tracking-[0.08em] text-crm-muted uppercase">
            All products · {e.products.length}
          </span>
          {e.products.map((p, i) => (
            <span key={i} className="flex justify-between gap-3">
              <span>{p.name}</span>
              <span className="text-crm-muted">{quantityText(p.quantity, p.unit)}</span>
            </span>
          ))}
        </HoverCard>
      )}
    </span>
  );
}

function NoteCell({ e, today }: { e: EnquirySummary; today: string }) {
  const n = e.lastNote;
  if (!n) return <span className="text-crm-muted">–</span>;
  return (
    <HoverCard
      align="right"
      trigger={
        <span className="flex max-w-[230px] items-baseline gap-2">
          <span className="truncate">{n.text}</span>
          <span className="shrink-0 text-[12px] text-crm-muted">{noteTime(n.at, today)}</span>
        </span>
      }
    >
      <span className="mb-1 block text-[11px] font-bold tracking-[0.08em] text-crm-muted uppercase">
        Last conversation note
      </span>
      <span className="block text-ink">{n.text}</span>
      <span className="mt-1 flex items-center gap-1 text-crm-muted">
        <KindIcon kind={n.kind} /> {kindLabel[n.kind]} · {noteTime(n.at, today)}
      </span>
      <Link href={`/admin/enquiries/${e.reference}?view=all`} className="mt-2 block font-semibold">
        Open the enquiry timeline →
      </Link>
    </HoverCard>
  );
}

const iconLink =
  "inline-flex size-8 items-center justify-center rounded-[8px] text-crm-muted hover:bg-crm-hover hover:text-primary";

/** Email, WhatsApp, Call and More for one enquiry. */
export function RowActions({ e, deleted }: { e: EnquirySummary; deleted?: boolean }) {
  const phone = e.customer.phone.replace(/[^\d+]/g, "");
  const wa = phone.replace(/^\+/, "");
  const waNumber = wa.length === 10 ? `91${wa}` : wa;
  return (
    <span className="flex items-center justify-end gap-0.5">
      <Link
        href={`/admin/enquiries/${e.reference}?compose=1#compose`}
        className={iconLink}
        aria-label={`Email the buyer of ${e.reference}`}
        title="Email"
      >
        <Mail aria-hidden="true" className="size-4" />
      </Link>
      {phone ? (
        <a
          href={`https://wa.me/${waNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          className={iconLink}
          aria-label={`WhatsApp the buyer of ${e.reference} (opens WhatsApp)`}
          title="WhatsApp"
        >
          <MessageCircle aria-hidden="true" className="size-4" />
        </a>
      ) : (
        <span
          className={cn(iconLink, "opacity-40 hover:bg-transparent hover:text-crm-muted")}
          title="No phone number"
          aria-hidden="true"
        >
          <MessageCircle className="size-4" />
        </span>
      )}
      {phone ? (
        <a
          href={`tel:${phone}`}
          className={iconLink}
          aria-label={`Call the buyer of ${e.reference}`}
          title="Call"
        >
          <Phone aria-hidden="true" className="size-4" />
        </a>
      ) : (
        <span
          className={cn(iconLink, "opacity-40 hover:bg-transparent hover:text-crm-muted")}
          title="No phone number"
          aria-hidden="true"
        >
          <Phone className="size-4" />
        </span>
      )}
      <RowMenu enquiryId={e.id} reference={e.reference} deleted={deleted ?? Boolean(e.deletedAt)} />
    </span>
  );
}

export function EnquiryTable({
  rows,
  today,
  hidden = [],
  compact = false,
  selectable = false,
  menus,
  className,
}: {
  rows: EnquirySummary[];
  today: string;
  /** Columns the user has hidden with Manage columns. */
  hidden?: ListColumn[];
  /** The dashboard's shorter table. */
  compact?: boolean;
  /** Tick boxes for exporting chosen rows (form="enquiry-export"). */
  selectable?: boolean;
  /** Sort and search menus in the column headers, with the list's current address query. */
  menus?: { query: string };
  className?: string;
}) {
  const header = (id: ListColumn | "reference", label: string, align?: "right") =>
    menus ? (
      <ColumnMenu
        {...columnMenus[id]}
        label={label}
        query={menus.query}
        stages={stages.map((s) => ({ id: s.id, label: s.label }))}
        align={align}
      />
    ) : (
      label
    );
  const td = cn(table.td, "py-2!");
  const show = (c: ListColumn) => (compact ? compactColumns.includes(c) : !hidden.includes(c));
  const sticky = "sticky z-[1] bg-canvas group-hover/row:bg-crm-hover";
  // A hairline on the inner edge of the fixed columns, so scrolled columns read as passing under.
  const edgeLeft = "shadow-[inset_-1px_0_0_var(--color-crm-line)]";
  const edgeRight = "shadow-[inset_1px_0_0_var(--color-crm-line)]";
  return (
    <div className={cn(table.wrap, "relative", className)}>
      <table className={cn(table.table, compact ? "min-w-[760px]" : "min-w-[1040px]")}>
        <thead>
          <tr className={table.headRow}>
            {selectable && (
              <th className={cn(table.th, "sticky left-0 z-[2] w-10 bg-crm-head")}>
                <span className="sr-only">Choose</span>
              </th>
            )}
            <th
              className={cn(
                table.th,
                "sticky z-[2] bg-crm-head whitespace-nowrap",
                edgeLeft,
                selectable ? "left-10 pl-2!" : "left-0",
              )}
            >
              {header("reference", "Enquiry no.")}
            </th>
            {listColumns
              .filter((c) => show(c.id))
              .map((c) => (
                <th key={c.id} className={cn(table.th, "whitespace-nowrap")}>
                  {header(c.id, c.label, c.id === "note" ? "right" : undefined)}
                </th>
              ))}
            <th className={cn(table.th, edgeRight, "sticky right-0 z-[2] bg-crm-head text-right")}>
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => {
            const fu = followUpState(e, today);
            return (
              <tr key={e.id} className={cn(table.row, "group/row")}>
                {selectable && (
                  <td className={cn(td, sticky, "left-0 w-10")}>
                    <input
                      type="checkbox"
                      name="ids"
                      value={e.id}
                      form="enquiry-export"
                      aria-label={`Choose ${e.reference}`}
                      className="size-4 accent-primary"
                    />
                  </td>
                )}
                <td
                  className={cn(
                    td,
                    sticky,
                    edgeLeft,
                    "whitespace-nowrap",
                    selectable ? "left-10 pl-2!" : "left-0",
                  )}
                >
                  <Link href={`/admin/enquiries/${e.reference}`} className={mono}>
                    {e.reference}
                  </Link>
                </td>
                {show("buyer") && (
                  <td className={cn(td, "max-w-[200px]")}>
                    <BuyerCell e={e} />
                  </td>
                )}
                {show("poc") && (
                  <td className={cn(td, "max-w-[150px] truncate whitespace-nowrap")}>{poc(e)}</td>
                )}
                {show("product") && (
                  <td className={cn(td, "max-w-[200px]")}>
                    <ProductCell e={e} />
                  </td>
                )}
                {show("source") && (
                  <td className={cn(td, "max-w-[180px] truncate whitespace-nowrap")}>
                    {e.type === "reference" ? (
                      <>
                        Reference
                        <span className="text-[12.5px] text-crm-muted">
                          {" "}
                          · {e.referrer?.business || "Partner business"}
                        </span>
                      </>
                    ) : (
                      sourceLabel(e.source)
                    )}
                  </td>
                )}
                {show("created") && (
                  <td className={cn(td, "whitespace-nowrap")}>{createdText(e, today)}</td>
                )}
                {show("stage") && (
                  <td className={cn(td, "whitespace-nowrap")}>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-bold",
                        toneClass[stageTone[e.stage]],
                      )}
                    >
                      {stageLabel(e.stage)}
                    </span>
                  </td>
                )}
                {show("followUp") && (
                  <td className={cn(td, "whitespace-nowrap", fu.className)}>{fu.text}</td>
                )}
                {show("note") && (
                  <td className={td}>
                    <NoteCell e={e} today={today} />
                  </td>
                )}
                <td className={cn(td, sticky, edgeRight, "right-0 py-1!")}>
                  <RowActions e={e} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Tablet and mobile: one card per enquiry, two per row from 640 px. */
export function EnquiryCards({
  rows,
  today,
  className,
}: {
  rows: EnquirySummary[];
  today: string;
  className?: string;
}) {
  return (
    <ul className={cn("grid gap-3 p-3 sm:grid-cols-2", className)}>
      {rows.map((e) => {
        const fu = followUpState(e, today);
        const toneText = toneClass[stageTone[e.stage]]
          .split(" ")
          .find((c) => c.startsWith("text-"));
        return (
          <li
            key={e.id}
            className="flex min-w-0 flex-col gap-1.5 rounded-[12px] border border-crm-line bg-canvas p-3.5"
          >
            <div className="flex items-baseline justify-between gap-2">
              <Link href={`/admin/enquiries/${e.reference}`} className={cn(mono, "text-[12.5px]")}>
                {e.reference}
              </Link>
              <span className={cn("text-[12.5px] font-bold", toneText)}>{stageLabel(e.stage)}</span>
            </div>
            <p className="font-display text-[15px] font-bold text-crm-navy">
              {buyerName(e)}
              {e.repeatNo > 1 && (
                <span className="ml-1 text-[12.5px] text-crm-amber">(R-{e.repeatNo})</span>
              )}
            </p>
            <p className="text-[12.5px] text-crm-muted">
              {[
                e.customer.organisation ? e.customer.name : "",
                e.type === "reference"
                  ? `Reference via ${e.referrer?.business || "partner business"}`
                  : sourceLabel(e.source),
                `created ${createdText(e, today)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="text-[13.5px] font-semibold text-ink">
              {e.products[0] ? productLine(e.products[0]) : "No products yet"}
              {e.products.length > 1 && (
                <span className="font-normal text-crm-muted">
                  {" "}
                  +{" "}
                  {e.products.length === 2
                    ? productLine(e.products[1]!)
                    : `${e.products.length - 1} more`}
                </span>
              )}
            </p>
            <p className="flex justify-between gap-2 text-[12.5px]">
              <span className="text-crm-muted">Follow-up</span>
              <span className={fu.className}>
                {fu.text.startsWith("Today") ? "Today" : fu.text}
              </span>
            </p>
            {e.lastNote && (
              <div className="rounded-[8px] bg-crm-head px-3 py-2 text-[12.5px]">
                <p className="text-ink">{e.lastNote.text}</p>
                <p className="mt-0.5 flex items-center gap-1 text-crm-muted">
                  <KindIcon kind={e.lastNote.kind} />
                  {kindLabel[e.lastNote.kind]} · {noteTime(e.lastNote.at, today)}
                </p>
              </div>
            )}
            <div className="mt-auto flex items-center justify-between border-t border-crm-row pt-1.5">
              <Link
                href={`/admin/enquiries/${e.reference}`}
                className={iconLink}
                aria-label={`Open and edit ${e.reference}`}
                title="Open and edit"
              >
                <Pencil aria-hidden="true" className="size-4" />
              </Link>
              <Link
                href={`/admin/enquiries/${e.reference}#note`}
                className={iconLink}
                aria-label={`Add a note to ${e.reference}`}
                title="Add note"
              >
                <FileText aria-hidden="true" className="size-4" />
              </Link>
              <RowActions e={e} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- Option B: five-column list with a preview panel (Enquiries page, desktop) ---------- */

const dotClass: Record<string, string> = {
  blue: "bg-primary",
  teal: "bg-crm-teal",
  mint: "bg-crm-mint",
  purple: "bg-crm-purple",
  green: "bg-crm-green",
  grey: "bg-crm-muted",
};

/** Follow-up in the list's words: Today, 23 Dec · overdue, 25 Dec · pending, Not set. */
function previewFollowUp(e: EnquirySummary, today: string) {
  const s = followUpState(e, today);
  if (s.text.startsWith("Today")) return { ...s, main: "Today", note: "" };
  const [main, note] = s.text.split(" · ");
  return { ...s, main: main ?? s.text, note: note ?? "" };
}

const previewColumns: { id: ListColumn | "reference"; label: string; width?: string }[] = [
  { id: "reference", label: "Enquiry no.", width: "w-[152px]" },
  { id: "buyer", label: "Buyer · POC" },
  { id: "product", label: "Product", width: "w-[190px]" },
  { id: "stage", label: "Stage", width: "w-[150px]" },
  { id: "followUp", label: "Follow-up", width: "w-[128px]" },
];
export const PREVIEW_COLUMN_COUNT = previewColumns.length;

export function PreviewHead({ query }: { query: string }) {
  return (
    <thead className="sticky top-0 z-[2]">
      <tr>
        {previewColumns.map((c) => (
          <th
            key={c.id}
            scope="col"
            className={cn(
              "h-11 border-b border-crm-line bg-crm-head px-3 text-left text-[11px] font-bold tracking-[0.05em] whitespace-nowrap text-crm-muted uppercase",
              c.width,
            )}
          >
            <ColumnMenu
              {...columnMenus[c.id]}
              label={c.label}
              query={query}
              stages={stages.map((s) => ({ id: s.id, label: s.label }))}
              align={c.id === "followUp" ? "right" : undefined}
            />
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function previewCells(e: EnquirySummary, today: string): ReactNode[] {
  const fu = previewFollowUp(e, today);
  const first = e.products[0];
  return [
    <Link
      key="ref"
      href={`/admin/enquiries/${e.reference}`}
      className="font-mono text-[12.5px] font-medium whitespace-nowrap text-primary"
    >
      {e.reference}
    </Link>,
    <div key="buyer" className="min-w-0">
      <div className="flex min-w-0 items-baseline gap-1">
        <span
          className={cn(
            "truncate text-[13.5px] font-semibold text-ink",
            !e.customer.organisation && !e.customer.name && "font-normal text-crm-muted italic",
          )}
        >
          {buyerName(e)}
        </span>
        {e.repeatNo > 1 && (
          <span className="shrink-0 text-[12px] font-bold text-crm-amber">(R-{e.repeatNo})</span>
        )}
      </div>
      {e.customer.organisation && e.customer.name && (
        <div className="truncate text-[12.5px] text-crm-muted">{e.customer.name}</div>
      )}
    </div>,
    first ? (
      <span key="product" className="flex min-w-0 items-center gap-1.5">
        <span className="truncate text-[13.5px] font-medium text-ink">{productLine(first)}</span>
        {e.products.length > 1 && (
          <span className="shrink-0 rounded-full bg-crm-line px-1.5 text-[11px] font-bold text-crm-body">
            +{e.products.length - 1}
            <span className="sr-only"> more products</span>
          </span>
        )}
      </span>
    ) : (
      <span key="product" className="text-[13px] text-crm-muted">
        Not added yet
      </span>
    ),
    <span
      key="stage"
      className="inline-flex items-center gap-[7px] text-[13px] font-semibold whitespace-nowrap text-ink"
    >
      <span
        aria-hidden="true"
        className={cn("size-[7px] shrink-0 rounded-full", dotClass[stageTone[e.stage]])}
      />
      {stageLabel(e.stage)}
    </span>,
    <span key="fu" className={cn("text-[13px] whitespace-nowrap", fu.className)}>
      {fu.main}
      {fu.note && <span className="text-[12px] font-medium"> · {fu.note}</span>}
    </span>,
  ];
}

export const previewLabel = (e: EnquirySummary) =>
  `${e.reference}, ${buyerName(e)}, ${stageLabel(e.stage)}`;

const panelButton =
  "inline-flex h-10 flex-1 basis-0 items-center justify-center gap-1.5 rounded-[10px] border border-crm-line bg-canvas text-[13px] font-semibold text-ink hover:bg-crm-hover hover:no-underline";

/** The selected enquiry: who, what, where from, when, the last note and what to do next. */
export function PreviewPanel({ e, today }: { e: EnquirySummary; today: string }) {
  const fu = previewFollowUp(e, today);
  const phone = e.customer.phone.replace(/[^\d+]/g, "");
  const wa = phone.replace(/^\+/, "");
  const waNumber = wa.length === 10 ? `91${wa}` : wa;
  const createdTime = noteTime(e.createdAt, today).split(" ").pop();
  const created = `${createdText(e, today)} · ${createdTime}`;
  const detail = (label: string, value: ReactNode) => (
    <div className="flex justify-between gap-3 border-b border-crm-row py-[9px] text-[13.5px]">
      <span className="text-crm-muted">{label}</span>
      <span className="min-w-0 text-right font-semibold text-ink">{value}</span>
    </div>
  );
  const noPhone = (label: string, icon: ReactNode) => (
    <span className={cn(panelButton, "opacity-40 hover:bg-canvas")} title="No phone number">
      {icon}
      {label}
      <span className="sr-only"> (no phone number)</span>
    </span>
  );
  return (
    <aside
      aria-label={`Selected enquiry ${e.reference}`}
      className="flex flex-col gap-3.5 rounded-[14px] border border-crm-line bg-canvas p-[18px]"
    >
      <div className="flex items-center justify-between gap-2">
        <Link
          href={`/admin/enquiries/${e.reference}`}
          className="font-mono text-[12.5px] font-medium text-primary"
        >
          {e.reference}
        </Link>
        <span className="flex items-center gap-1">
          <span
            className={cn(
              "rounded-full px-2.5 py-[3px] text-xs font-bold whitespace-nowrap",
              toneClass[stageTone[e.stage]],
            )}
          >
            {stageLabel(e.stage)}
          </span>
          <RowMenu enquiryId={e.id} reference={e.reference} deleted={Boolean(e.deletedAt)} />
        </span>
      </div>
      <div>
        <b className="font-display text-lg font-bold text-crm-navy">
          {buyerName(e)}
          {e.repeatNo > 1 && (
            <span className="ml-1 text-[13px] text-crm-amber">(R-{e.repeatNo})</span>
          )}
        </b>
        <p className="mt-0.5 text-[13.5px] break-words text-crm-muted">
          {[e.customer.organisation ? e.customer.name : "", e.customer.email]
            .filter(Boolean)
            .join(" · ") || "No contact details yet"}
        </p>
      </div>
      <div>
        {detail(
          e.products.length > 1 ? `Products · ${e.products.length}` : "Product",
          e.products.length ? (
            <span className="flex flex-col">
              {e.products.map((p, i) => (
                <span key={i}>{productLine(p)}</span>
              ))}
            </span>
          ) : (
            <span className="font-normal text-crm-muted">Not added yet</span>
          ),
        )}
        {detail(
          "Source",
          e.type === "reference" ? (
            <>
              Reference
              <br />
              <span className="font-medium text-crm-muted">
                via {e.referrer?.business || "partner business"}
              </span>
            </>
          ) : (
            sourceLabel(e.source)
          ),
        )}
        {detail("Created", created)}
        {detail(
          "Follow-up",
          <span className={fu.className}>
            {fu.main}
            {fu.note && <span className="text-[12px] font-medium"> · {fu.note}</span>}
          </span>,
        )}
        {e.ownerName && detail("Owner", e.ownerName)}
      </div>
      <div className="flex flex-col gap-1.5 rounded-[12px] border border-crm-row bg-crm-head p-3">
        <span className="text-[11px] font-bold tracking-[0.06em] text-crm-muted uppercase">
          Last conversation note
        </span>
        {e.lastNote ? (
          <>
            <span className="text-sm leading-normal text-ink">{e.lastNote.text}</span>
            <span className="inline-flex items-center gap-1.5 text-xs text-crm-muted">
              <KindIcon kind={e.lastNote.kind} />
              {kindLabel[e.lastNote.kind]} · {noteTime(e.lastNote.at, today)}
            </span>
          </>
        ) : (
          <span className="text-sm text-crm-muted">Nothing logged yet</span>
        )}
      </div>
      <div className="flex gap-2">
        <Link
          href={`/admin/enquiries/${e.reference}?compose=1#compose`}
          className={cn(panelButton, "border-0 bg-primary text-white hover:bg-crm-navy")}
        >
          <Mail aria-hidden="true" className="size-4" />
          Email
        </Link>
        {phone ? (
          <a
            href={`https://wa.me/${waNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className={panelButton}
          >
            <MessageCircle aria-hidden="true" className="size-4" />
            WhatsApp
            <span className="sr-only"> (opens WhatsApp)</span>
          </a>
        ) : (
          noPhone("WhatsApp", <MessageCircle aria-hidden="true" className="size-4" />)
        )}
        {phone ? (
          <a href={`tel:${phone}`} className={panelButton}>
            <Phone aria-hidden="true" className="size-4" />
            Call
          </a>
        ) : (
          noPhone("Call", <Phone aria-hidden="true" className="size-4" />)
        )}
      </div>
      <div className="flex gap-2">
        <Link href={`/admin/enquiries/${e.reference}#note`} className={panelButton}>
          <FileText aria-hidden="true" className="size-4" />
          Add note
        </Link>
        <Link href={`/admin/enquiries/${e.reference}`} className={panelButton}>
          <Pencil aria-hidden="true" className="size-4" />
          Open enquiry
        </Link>
      </div>
    </aside>
  );
}
