"use client";

import { Columns3, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const COLUMNS_COOKIE = "crm_enquiry_cols";

/** Manage columns: tick the columns to show. The choice is kept in this browser for a year. */
/** Remembers the hidden columns for a year, for the server to read. */
function saveHiddenColumns(keys: string[]) {
  document.cookie = `${COLUMNS_COOKIE}=${keys.join(".")}; path=/admin; max-age=31536000; samesite=lax`;
}

export function ManageColumns({
  columns,
  hidden,
}: {
  columns: { id: string; label: string }[];
  hidden: string[];
}) {
  const router = useRouter();
  const [off, setOff] = useState(new Set(hidden));
  const [pending, start] = useTransition();
  const save = (next: Set<string>) => {
    setOff(next);
    saveHiddenColumns([...next]);
    start(() => router.refresh());
  };
  return (
    <details className="relative">
      <summary className="flex h-[42px] cursor-pointer list-none items-center gap-2 px-3.5 text-[13px] font-semibold text-crm-body hover:bg-crm-hover [&::-webkit-details-marker]:hidden">
        <Columns3 aria-hidden="true" className="size-4" />
        Manage columns
      </summary>
      <fieldset className="absolute right-0 z-40 mt-1 w-60 rounded-[10px] border border-crm-line bg-canvas p-2 shadow-lg">
        <legend className="sr-only">Columns to show</legend>
        {columns.map((c) => (
          <label
            key={c.id}
            className="flex items-center gap-2 rounded-[6px] px-2 py-1.5 text-[13px] hover:bg-crm-hover"
          >
            <input
              type="checkbox"
              checked={!off.has(c.id)}
              disabled={pending}
              onChange={(e) => {
                const next = new Set(off);
                if (e.target.checked) next.delete(c.id);
                else next.add(c.id);
                save(next);
              }}
              className="size-4 accent-primary"
            />
            {c.label}
          </label>
        ))}
        <p className="px-2 pt-1 text-xs text-crm-muted">Enquiry no. and actions always show.</p>
      </fieldset>
    </details>
  );
}

/** A select that submits its form as soon as it changes (rows per page, sort). */
export function AutoSubmitSelect({
  name,
  value,
  label,
  children,
  className,
}: {
  name: string;
  value: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex items-center", className)}>
      <span className="sr-only">{label}</span>
      <select
        name={name}
        defaultValue={value}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="h-[42px] cursor-pointer bg-transparent px-3 text-[13px] font-semibold text-crm-body focus:outline-none"
      >
        {children}
      </select>
    </label>
  );
}

/** Reloads the list (new emails and follow-ups may have arrived). */
export function RefreshButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      onClick={() => start(() => router.refresh())}
      aria-label="Refresh the list"
      title="Refresh"
      className="inline-flex size-8 items-center justify-center rounded-[8px] bg-crm-navy text-white hover:brightness-110 disabled:opacity-60"
      disabled={pending}
    >
      <RefreshCw aria-hidden="true" className={cn("size-4", pending && "opacity-60")} />
    </button>
  );
}
