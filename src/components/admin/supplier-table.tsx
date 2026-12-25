"use client";

import { Check, Copy, Send, Star } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export interface SupplierRow {
  id: string;
  name: string;
  typeLabel: string;
  status: string;
  statusLabel: string;
  place: string;
  contactName: string;
  email: string;
  phone: string;
  emails: string[];
  certifications: string[];
  rating?: number;
  ingredientCount: number;
  preview: string[];
  /** With an ingredient filter: one line per matching offer. */
  offers?: { name: string; grade: string; price: string; moq: string; lead: string }[];
}

/**
 * The supplier list. Rows can be ticked (all are ticked to start with) and the email addresses of
 * the ticked suppliers copied, to paste into Bcc.
 */
export function SupplierTable({
  rows,
  showOffers,
  ingredient = "",
}: {
  rows: SupplierRow[];
  showOffers: boolean;
  /** The ingredient filter, carried into a request for quotation. */
  ingredient?: string;
}) {
  const [unticked, setUnticked] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const selected = rows.filter((r) => !unticked.has(r.id));
  const emails = useMemo(
    () => [...new Set(selected.filter((r) => r.status === "active").flatMap((r) => r.emails))],
    [selected],
  );
  const allTicked = unticked.size === 0;
  const skipped = selected.filter((r) => r.status !== "active" || r.emails.length === 0).length;

  const rfqHref = `/admin/rfqs/new?${new URLSearchParams([
    ...(ingredient ? [["ingredient", ingredient]] : []),
    ...selected.map((r) => ["supplier", r.id]),
  ]).toString()}`;

  const toggle = (id: string) => {
    setCopied(false);
    setUnticked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="text-crm-muted">
          {selected.length} of {rows.length} ticked
        </span>
        {selected.length > 0 ? (
          <Link
            href={rfqHref}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-primary px-3 font-semibold text-white hover:bg-primary-hover"
          >
            <Send className="size-4" aria-hidden="true" />
            Request quotation from {selected.length}
          </Link>
        ) : (
          <span className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-primary px-3 font-semibold text-white opacity-50">
            <Send className="size-4" aria-hidden="true" />
            Request quotation
          </span>
        )}
        <button
          type="button"
          disabled={emails.length === 0}
          onClick={() => {
            void navigator.clipboard?.writeText(emails.join(", ")).then(() => setCopied(true));
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-crm-line bg-canvas px-3 font-semibold text-primary hover:border-primary disabled:opacity-50"
        >
          {copied ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copied
            ? "Copied"
            : `Copy ${emails.length} email address${emails.length === 1 ? "" : "es"}`}
        </button>
        {skipped > 0 && (
          <span className="text-xs text-ink-subtle">
            {skipped} ticked supplier{skipped === 1 ? " has" : "s have"} no email or{" "}
            {skipped === 1 ? "is" : "are"} not active, so {skipped === 1 ? "is" : "are"} left out.
          </span>
        )}
        <span role="status" className="sr-only">
          {copied ? `${emails.length} email addresses copied` : ""}
        </span>
      </div>

      <div className="mt-3 overflow-x-auto rounded-[14px] border border-crm-line bg-canvas">
        <table className="w-full text-left text-sm">
          <thead className="bg-crm-head text-xs font-semibold tracking-wide text-crm-muted uppercase">
            <tr>
              <th scope="col" className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label="Tick all suppliers"
                  checked={allTicked}
                  onChange={() => {
                    setCopied(false);
                    setUnticked(allTicked ? new Set(rows.map((r) => r.id)) : new Set());
                  }}
                  className="size-4 accent-primary"
                />
              </th>
              <th scope="col" className="px-4 py-3">
                Supplier
              </th>
              <th scope="col" className="px-4 py-3">
                Contact
              </th>
              <th scope="col" className="px-4 py-3">
                {showOffers ? "Their offer" : "Ingredients"}
              </th>
              <th scope="col" className="px-4 py-3">
                Certifications
              </th>
              <th scope="col" className="px-4 py-3">
                Rating
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-crm-row">
            {rows.map((r) => (
              <tr
                key={r.id}
                className={cn(
                  "align-top hover:bg-crm-head/60",
                  r.status !== "active" && "text-crm-muted",
                )}
              >
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label={`Tick ${r.name}`}
                    checked={!unticked.has(r.id)}
                    onChange={() => toggle(r.id)}
                    className="size-4 accent-primary"
                  />
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/suppliers/${r.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {r.name}
                  </Link>
                  <span className="block text-xs text-ink-subtle">
                    {[r.typeLabel, r.place].filter(Boolean).join(" · ")}
                  </span>
                  {r.status !== "active" && (
                    <span
                      className={cn(
                        "mt-1 inline-flex rounded px-1.5 text-[11px] font-semibold",
                        r.status === "blocked"
                          ? "bg-danger-soft text-danger"
                          : "bg-crm-head text-crm-muted",
                      )}
                    >
                      {r.statusLabel}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {r.contactName && <span className="block text-ink">{r.contactName}</span>}
                  {r.email && (
                    <a
                      href={`mailto:${r.email}`}
                      className="block break-all text-primary hover:underline"
                    >
                      {r.email}
                    </a>
                  )}
                  {r.phone && <span className="block text-xs text-ink-subtle">{r.phone}</span>}
                </td>
                <td className="max-w-sm px-4 py-3">
                  {showOffers && r.offers ? (
                    <ul className="space-y-1">
                      {r.offers.map((o, i) => (
                        <li key={i}>
                          <span className="font-medium text-ink">{o.name}</span>
                          {o.grade && <span className="text-crm-muted"> · {o.grade}</span>}
                          <span className="block text-xs text-crm-muted">
                            {[
                              o.price || "No price yet",
                              o.moq && `MOQ ${o.moq}`,
                              o.lead && `${o.lead} lead time`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-crm-muted">
                      <span className="font-medium text-ink">{r.ingredientCount}</span>
                      {r.preview.length > 0 && (
                        <span className="line-clamp-2 text-xs">
                          {r.preview.join(", ")}
                          {r.ingredientCount > r.preview.length ? " …" : ""}
                        </span>
                      )}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className="flex max-w-56 flex-wrap gap-1">
                    {r.certifications.map((c) => (
                      <span
                        key={c}
                        className="rounded bg-crm-head px-1.5 py-0.5 text-[11px] font-medium text-crm-muted"
                      >
                        {c}
                      </span>
                    ))}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {r.rating ? (
                    <span className="inline-flex items-center gap-1 text-ink">
                      <Star className="size-4 fill-current text-amber-500" aria-hidden="true" />
                      {r.rating}
                      <span className="sr-only"> out of 5</span>
                    </span>
                  ) : (
                    <span className="text-xs text-ink-subtle">Not rated</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
