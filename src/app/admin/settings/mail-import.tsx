"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ActionButton, CrmForm } from "@/components/crm/crm-form";
import { btn, field } from "@/components/crm/ui";
import type { MailImport } from "@/lib/crm/google";
import { cn } from "@/lib/utils";
import { startImportAction, stopImportAction } from "./actions";

const EARLIEST = "2004-01-01";

/** The date and "sent mail too" fields, shared by Connect and "Bring in older email". */
function DateFields({
  today,
  defaultFrom,
  idPrefix,
}: {
  today: string;
  defaultFrom: string;
  idPrefix: string;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label htmlFor={`${idPrefix}-from`} className="min-w-[190px]">
        <span className={field.label}>Bring in email from</span>
        <input
          id={`${idPrefix}-from`}
          name="from"
          type="date"
          min={EARLIEST}
          max={today}
          defaultValue={defaultFrom}
          required
          className={field.input}
        />
      </label>
      <label className="flex h-[42px] items-center gap-2 text-[13px] text-crm-body">
        <input
          type="checkbox"
          name="sent"
          value="yes"
          defaultChecked
          className="size-[18px] accent-primary"
        />
        Include sent mail
      </label>
    </div>
  );
}

/**
 * Connect (or reconnect) a Google mailbox, choosing how far back to bring in email. A plain form:
 * the browser goes to Google and comes back to Settings.
 */
export function ConnectForm({
  label,
  today,
  defaultFrom,
}: {
  label: string;
  today: string;
  defaultFrom: string;
}) {
  return (
    <form
      action="/api/admin/google/connect"
      method="get"
      className="flex flex-col gap-3 rounded-[12px] border border-crm-line bg-canvas/50 p-3"
    >
      <DateFields today={today} defaultFrom={defaultFrom} idPrefix="connect" />
      <p className={field.hint}>
        Any past date works. Everything from that date is brought in once Google says yes, then new
        mail keeps arriving by itself.
      </p>
      <div>
        <button type="submit" className={cn(btn.base, btn.primary)}>
          {label}
        </button>
      </div>
    </form>
  );
}

const formatter = new Intl.NumberFormat("en-IN");

function describe(job: MailImport): string {
  if (job.state === "listing")
    return job.total
      ? `Finding emails… ${formatter.format(job.total)} found so far`
      : "Finding emails…";
  return `Bringing in emails: ${formatter.format(job.done)} of ${formatter.format(job.total)} checked · ${formatter.format(job.stored)} new${skippedText(job)}`;
}

function skippedText(job: MailImport): string {
  return job.skipped ? ` · ${formatter.format(job.skipped)} could not be read` : "";
}

/** Why the bar is not moving, when it is not: shown instead of a bar that sits still. */
type Waiting = "" | "held" | "failed";

/**
 * The import on a connected mailbox: a progress bar that keeps the import moving while Settings is
 * open (it also carries on in the background), or the form to start one.
 */
export function MailboxImport({
  accountId,
  initial,
  canChange,
  today,
  defaultFrom,
  fromLabel,
}: {
  accountId: string;
  initial: MailImport;
  canChange: boolean;
  today: string;
  defaultFrom: string;
  /** The import date written out, e.g. "1 Apr 2026". */
  fromLabel?: string;
}) {
  const router = useRouter();
  const [job, setJob] = useState(initial);
  const [problem, setProblem] = useState("");
  const [waiting, setWaiting] = useState<Waiting>("");
  const running = job.state === "listing" || job.state === "importing";
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    if (!running) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let misses = 0;
    const step = async () => {
      try {
        const response = await fetch("/api/admin/google/import", { method: "POST" });
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as {
          results?: {
            accountId: string;
            state: MailImport["state"];
            total: number;
            done: number;
            stored: number;
            skipped: number;
            error?: string;
          }[];
        };
        const mine = data.results?.find((r) => r.accountId === accountId);
        if (!alive.current) return;
        misses = mine ? 0 : misses + 1;
        setWaiting(misses >= 3 ? "held" : "");
        if (mine) {
          setProblem(mine.error ?? "");
          setJob((j) => ({ ...j, ...mine, error: mine.error ?? "" }));
          if (mine.state === "done") {
            router.refresh();
            return;
          }
        }
        // Another step may hold this mailbox (another tab, or the background sync): wait a little.
        timer = setTimeout(step, mine?.error ? 15_000 : mine ? 300 : 4_000);
      } catch {
        if (!alive.current) return;
        setWaiting("failed");
        timer = setTimeout(step, 10_000);
      }
    };
    timer = setTimeout(step, 200);
    return () => {
      alive.current = false;
      if (timer) clearTimeout(timer);
    };
  }, [running, accountId, router]);

  if (running) {
    const pct =
      job.state === "importing" && job.total > 0
        ? Math.min(100, Math.round((job.done / job.total) * 100))
        : 0;
    return (
      <div className="mt-2 rounded-[10px] bg-crm-blue-soft p-3 text-[13px] text-primary">
        <p className="font-semibold" role="status" aria-live="polite">
          {describe(job)}
          {fromLabel ? ` · from ${fromLabel}` : ""}
        </p>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-white"
          role="progressbar"
          aria-label="Import progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <div
            className={cn(
              "h-full rounded-full bg-primary",
              job.state === "listing" && "w-1/4 animate-pulse",
            )}
            style={job.state === "importing" ? { width: `${Math.max(pct, 2)}%` } : undefined}
          />
        </div>
        {waiting && !(problem || job.error) && (
          <p className="mt-2 text-xs font-semibold text-crm-amber">
            {waiting === "failed"
              ? "The last step did not finish. Trying again in a few seconds."
              : "Waiting for the step already running to finish (up to a minute)."}
          </p>
        )}
        {(problem || job.error) && (
          <p className="mt-2 text-xs font-semibold text-crm-red">
            Paused: {problem || job.error}. It retries by itself.
          </p>
        )}
        <p className="mt-2 text-xs text-crm-muted">
          You can leave this page; the import carries on in the background (faster while Settings is
          open).
        </p>
        {canChange && (
          <div className="mt-2">
            <ActionButton
              action={stopImportAction}
              fields={{ accountId }}
              className={cn(btn.base, btn.outline, btn.small)}
            >
              Stop import
            </ActionButton>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-2">
      {job.state === "done" && (
        <p className="text-xs text-teal-text">
          Brought in {formatter.format(job.stored)} emails
          {fromLabel ? ` from ${fromLabel}` : ""} ({formatter.format(job.total)} checked
          {skippedText(job)}).
          {job.skipped > 0 && " Emails that could not be read are still in Gmail."}
        </p>
      )}
      {job.state === "stopped" && (
        <p className="text-xs text-crm-muted">
          Import stopped after {formatter.format(job.done)} of {formatter.format(job.total)} emails.
        </p>
      )}
      {canChange && (
        <details className="mt-1">
          <summary className="cursor-pointer text-[13px] font-semibold text-primary">
            Bring in older email
          </summary>
          <div className="mt-2">
            <CrmForm
              action={startImportAction}
              submitLabel="Start bringing in"
              pendingLabel="Starting…"
              small
            >
              <input type="hidden" name="accountId" value={accountId} />
              <DateFields
                today={today}
                defaultFrom={defaultFrom}
                idPrefix={`import-${accountId}`}
              />
              <p className={field.hint}>
                Emails already in the CRM are skipped, so it is safe to pick an earlier date again.
              </p>
            </CrmForm>
          </div>
        </details>
      )}
    </div>
  );
}
