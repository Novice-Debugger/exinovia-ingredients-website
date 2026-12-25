import Link from "next/link";
import type { CrmEvent } from "@/lib/crm/enquiries";
import { dateTime, shortDate } from "@/lib/crm/dates";
import { statusLabel } from "@/lib/enquiry/present";
import { cn } from "@/lib/utils";
import { Chip, type Tone } from "./ui";

/** How one timeline entry reads: a tag, a title and the text below it. */
/** "2026-12-28" in an event note reads as "28 Dec". */
const readableDates = (text: string) =>
  text.replace(/\b\d{4}-\d{2}-\d{2}\b/g, (iso) => shortDate(iso));

export function describeEvent(
  e: CrmEvent,
  names: { customer: string; supplier: (id?: string) => string },
): { tag: string; tone: Tone; title: string; body?: string; highlight?: boolean; href?: string } {
  const label = (status?: string) => (status ? statusLabel(status) : "");
  switch (e.type) {
    case "registered":
      return { tag: "System", tone: "grey", title: e.note || "Registered" };
    case "delivery": {
      const ack = e.note.startsWith("Customer acknowledgement");
      if (ack && e.note.includes(": sent"))
        return {
          tag: "Email out",
          tone: "blue",
          title: `Acknowledgement sent to ${names.customer}`,
          body: "Sent automatically by the website form.",
        };
      return { tag: "System", tone: "grey", title: e.note };
    }
    case "status_change":
      return {
        tag: "Stage",
        tone: "teal",
        title: `Stage changed: ${label(e.fromStatus)} → ${label(e.toStatus)}${e.meta.automatic ? " · automatic" : ""}`,
        body: e.note || undefined,
      };
    case "note":
      return { tag: "Note", tone: "amber", title: "Note", body: e.note, highlight: true };
    case "call":
      return {
        tag: "Call",
        tone: "amber",
        title: `Call with ${e.side === "supplier" ? names.supplier(e.supplierId) : names.customer}`,
        body: e.note,
        highlight: true,
      };
    case "buyer_step":
      return { tag: "Buyer step", tone: "blue", title: e.note };
    case "follow_up":
      return {
        tag: "Follow-up",
        tone: "red",
        title: readableDates(
          e.side === "supplier" ? `${names.supplier(e.supplierId)} · ${e.note}` : e.note,
        ),
      };
    case "rfq_sent": {
      const to = Array.isArray(e.meta.to) ? (e.meta.to as string[]).join(", ") : "";
      return {
        tag: "Email out",
        tone: "blue",
        title: e.note,
        body: `To ${names.supplier(e.supplierId)}${to ? ` (${to})` : ""}`,
      };
    }
    case "quote":
      return { tag: "Quote", tone: "green", title: `${names.supplier(e.supplierId)} · ${e.note}` };
    case "selected":
      return { tag: "Chosen", tone: "green", title: e.note };
    case "no_reply":
      return { tag: "No reply", tone: "red", title: `${names.supplier(e.supplierId)} · ${e.note}` };
    case "supplier_added":
    case "supplier_removed":
      return {
        tag: "Supplier",
        tone: "grey",
        title: e.type === "supplier_removed" ? `${names.supplier(e.supplierId)} removed` : e.note,
      };
    case "outcome":
      return {
        tag: "Order",
        tone: "green",
        title: "Buyer's order recorded",
        body: `${e.note}${typeof e.meta.orderValue === "number" ? ` · order value ₹${e.meta.orderValue.toLocaleString("en-IN")}` : ""}`,
      };
    case "email":
      return {
        tag: e.meta.direction === "out" ? "Email out" : "Email in",
        tone: e.meta.direction === "out" ? "blue" : "teal",
        title: e.note,
        body: typeof e.meta.preview === "string" && e.meta.preview ? e.meta.preview : undefined,
        href: typeof e.meta.emailId === "string" ? `/admin/email?id=${e.meta.emailId}` : undefined,
      };
    case "quotation":
      return {
        tag: "Quotation",
        tone: "green",
        title: e.note,
        href:
          typeof e.meta.quotationId === "string"
            ? `/admin/quotations/${e.meta.quotationId}`
            : undefined,
      };
    case "thank_you_draft":
      return { tag: "To do", tone: "amber", title: e.note, highlight: true };
    case "product":
    case "products_cleared":
    case "owner":
      return { tag: "Change", tone: "grey", title: e.note };
    default:
      return { tag: "System", tone: "grey", title: e.note || e.type };
  }
}

export function Timeline({
  events,
  names,
  empty = "Nothing here yet.",
  initial,
}: {
  events: CrmEvent[];
  names: { customer: string; supplier: (id?: string) => string };
  empty?: string;
  /** The enquiry as it arrived, shown last (oldest). */
  initial?: { tag: string; title: string; body?: string; at: Date };
}) {
  if (events.length === 0 && !initial)
    return <p className="py-3 text-sm text-crm-muted">{empty}</p>;
  return (
    <ol className="flex flex-col gap-2.5">
      {events.map((e) => {
        const d = describeEvent(e, names);
        return (
          <li
            key={e.id}
            className={cn(
              "rounded-[12px] border px-3.5 py-3",
              d.highlight
                ? "border-crm-amber-edge/40 bg-crm-amber-soft/60"
                : "border-crm-line bg-canvas",
            )}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Chip tone={d.tone} className="text-[11px]">
                {d.tag}
              </Chip>
              <span className="ml-auto text-xs text-crm-muted">
                {dateTime(e.createdAt)}
                {e.actor ? ` · ${e.actor}` : ""}
              </span>
            </div>
            <p className="mt-1.5 text-[13.5px] font-semibold break-words text-ink">
              {d.href ? (
                <Link href={d.href} className="text-ink hover:text-primary hover:underline">
                  {d.title}
                </Link>
              ) : (
                d.title
              )}
            </p>
            {d.body && (
              <p className="mt-1.5 text-[13px] whitespace-pre-line text-crm-body">{d.body}</p>
            )}
          </li>
        );
      })}
      {initial && (
        <li className="rounded-[12px] border border-crm-line bg-crm-blue-soft/50 px-3.5 py-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Chip tone="blue" className="text-[11px]">
              {initial.tag}
            </Chip>
            <span className="ml-auto text-xs text-crm-muted">{dateTime(initial.at)}</span>
          </div>
          <p className="mt-1.5 text-[13.5px] font-semibold break-words text-ink">{initial.title}</p>
          {initial.body && (
            <p className="mt-1.5 text-[13px] whitespace-pre-line text-crm-body">{initial.body}</p>
          )}
        </li>
      )}
    </ol>
  );
}
