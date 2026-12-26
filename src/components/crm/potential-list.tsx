"use client";

import { Paperclip, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState, type ReactNode } from "react";
import { acceptEmailsAction, readAgainAction, skipEmailsAction } from "@/app/admin/email/actions";
import { MatchDialog, type MatchState } from "./match-dialog";
import { cn } from "@/lib/utils";
import { announce } from "./toast";
import { btn, Chip, type Tone } from "./ui";

/**
 * Potential new, read by Claude: a list of new emails with Claude's summary and type, each with a
 * checkbox for Accept / Skip in a batch, and the selected email's accept form.
 */

export interface PotentialRow {
  id: string;
  title: string;
  subject: string;
  time: string;
  attachments: boolean;
  summary: string;
  typeLabel: string;
  typeTone: Tone;
  readLabel: string;
  checkedByDefault: boolean;
  selected: boolean;
  href: string;
  editHref: string;
}

type Action = (state: MatchState, data: FormData) => Promise<MatchState>;

function useAction(action: Action) {
  return useActionState(async (state: MatchState, data: FormData) => {
    const result = await action(state, data);
    if (result.ok && result.message) announce(result.message);
    return result;
  }, {} as MatchState);
}

const sparkle = <Sparkles aria-hidden="true" className="size-3.5 shrink-0 text-[#B4541E]" />;

export function SummaryBox({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "flex items-start gap-2 rounded-[9px] bg-[#FCF1EA] px-3 py-2 text-[12.5px] leading-snug text-crm-body",
        className,
      )}
    >
      <span className="mt-0.5">{sparkle}</span>
      <span className="min-w-0">{children}</span>
    </span>
  );
}

export function PotentialList({
  rows,
  heading,
  subheading,
  tabs,
  more,
  footnote,
}: {
  rows: PotentialRow[];
  heading: string;
  subheading: string;
  tabs: ReactNode;
  more?: ReactNode;
  footnote: string;
}) {
  const router = useRouter();
  const [checked, setChecked] = useState<Set<string>>(
    () => new Set(rows.filter((r) => r.checkedByDefault).map((r) => r.id)),
  );
  const [acceptState, accept, accepting] = useAction(acceptEmailsAction);
  const [skipState, skip, skipping] = useAction(skipEmailsAction);
  const ids = rows.map((r) => r.id).filter((id) => checked.has(id));
  const all = rows.length > 0 && ids.length === rows.length;
  const toggle = (id: string, on: boolean) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const send = (action: (data: FormData) => void) => {
    const data = new FormData();
    for (const id of ids) data.append("emailId", id);
    data.set("sendAck", "yes");
    startTransition(() => action(data));
  };
  const problem = [acceptState, skipState].find((s) => s.message && !s.ok)?.message;

  return (
    <section
      aria-labelledby="potential-heading"
      className="min-w-0 overflow-hidden rounded-[14px] border border-crm-line bg-canvas"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-crm-line px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-[#FCF1EA]">
            <Sparkles aria-hidden="true" className="size-[18px] text-[#B4541E]" />
          </span>
          <div className="min-w-0">
            <h2 id="potential-heading" className="font-display text-base font-bold text-crm-navy">
              {heading}
            </h2>
            <p className="text-[12.5px] text-crm-muted">{subheading}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={ids.length === 0 || skipping || accepting}
            onClick={() => send(skip)}
            className={cn(btn.base, btn.outline, "h-10 text-ink")}
          >
            {skipping ? "Skipping…" : "Skip"}
          </button>
          <button
            type="button"
            disabled={ids.length === 0 || accepting || skipping}
            onClick={() => send(accept)}
            className={cn(btn.base, btn.primary, "h-10")}
          >
            {accepting ? "Accepting…" : `Accept ${ids.length} selected`}
          </button>
        </div>
      </div>
      {problem && (
        <p role="alert" className="border-b border-crm-line px-4 py-2 text-[13px] text-crm-red">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-crm-line px-4 py-2.5">
        {tabs}
        <label className="flex items-center gap-2 text-[13px] font-semibold text-crm-body">
          <input
            type="checkbox"
            checked={all}
            onChange={(e) =>
              setChecked(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())
            }
            className="size-4 accent-primary"
          />
          Select all
        </label>
      </div>
      {rows.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-crm-muted">
          Nothing to sort here. New emails from buyers, suppliers and manufacturers appear here as
          they arrive.
        </p>
      ) : (
        <ul>
          {rows.map((r) => (
            <li
              key={r.id}
              className={cn(
                "flex gap-3 border-b border-l-[3px] border-crm-row border-l-transparent px-4 py-3",
                r.selected && "border-l-primary bg-crm-blue-soft/50",
              )}
            >
              <input
                type="checkbox"
                checked={checked.has(r.id)}
                onChange={(e) => toggle(r.id, e.target.checked)}
                aria-label={`Select ${r.title}`}
                className="mt-0.5 size-[18px] shrink-0 accent-primary"
              />
              <div
                className="flex min-w-0 flex-1 cursor-pointer flex-col gap-1"
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a")) return;
                  router.push(r.href, { scroll: false });
                }}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <Link
                    href={r.href}
                    scroll={false}
                    aria-current={r.selected ? "true" : undefined}
                    className="min-w-0 truncate text-[13.5px] font-bold text-ink hover:no-underline"
                  >
                    {r.title}
                  </Link>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-crm-muted">
                    {r.attachments && (
                      <Paperclip aria-label="Has attachments" className="size-3.5" />
                    )}
                    {r.time}
                  </span>
                </span>
                <span className="truncate text-[13px] text-crm-body">
                  {r.subject || "(no subject)"}
                </span>
                <SummaryBox>{r.summary}</SummaryBox>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Chip tone={r.typeTone}>{r.typeLabel}</Chip>
                  <span className="text-xs font-semibold text-crm-muted">{r.readLabel}</span>
                  <Link
                    href={r.editHref}
                    className="ml-auto text-[12.5px] font-bold text-primary hover:underline"
                  >
                    Open and edit
                  </Link>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {more}
      <p className="px-4 py-3 text-xs leading-relaxed text-crm-muted">{footnote}</p>
    </section>
  );
}

/** The selected email's buttons: Read again and Accept (with the acknowledgement option). */
export function SelectedActions({
  emailId,
  acceptLabel,
  editHref,
  ackOption,
  canRead,
}: {
  emailId: string;
  acceptLabel: string;
  editHref: string;
  ackOption: boolean;
  canRead: boolean;
}) {
  const [ack, setAck] = useState(true);
  const [acceptState, accept, accepting] = useAction(acceptEmailsAction);
  const [answered, setAnswered] = useState<MatchState | null>(null);
  const [readState, read, reading] = useAction(readAgainAction);
  const problem = [acceptState, readState].find((s) => s.message && !s.ok)?.message;
  const post = (action: (data: FormData) => void, extra: Record<string, string> = {}) => {
    const data = new FormData();
    data.set("emailId", emailId);
    for (const [k, v] of Object.entries(extra)) data.set(k, v);
    startTransition(() => action(data));
  };
  return (
    <div className="flex flex-col gap-3">
      {ackOption && (
        <label className="flex items-start gap-2.5 rounded-[10px] border border-crm-line bg-crm-page/60 px-3 py-2.5 text-[13px] text-ink">
          <input
            type="checkbox"
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-primary"
          />
          Send the acknowledgement with the enquiry code, as a reply in the same thread
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <Link href={editHref} className={cn(btn.base, btn.outline, "h-10 text-ink")}>
          Open and edit
        </Link>
        <button
          type="button"
          disabled={!canRead || reading}
          title={canRead ? undefined : "Set up Claude capture in Settings to read again"}
          onClick={() => post(read)}
          className={cn(btn.base, btn.outline, "h-10 text-ink")}
        >
          {sparkle}
          {reading ? "Reading…" : "Read again"}
        </button>
        <button
          type="button"
          disabled={accepting}
          onClick={() => post(accept, { sendAck: ack && ackOption ? "yes" : "no", go: "yes" })}
          className={cn(btn.base, btn.primary, "h-10")}
        >
          {accepting ? "Accepting…" : acceptLabel}
        </button>
      </div>
      {problem && (
        <p role="alert" className="text-[13px] text-crm-red">
          {problem}
        </p>
      )}
      {acceptState.matches && answered !== acceptState && (
        <MatchDialog
          matches={acceptState.matches}
          noun="supplier"
          addLabel="Add to this supplier"
          onAdd={(id) => {
            setAnswered(acceptState);
            post(accept, { sendAck: "no", go: "yes", matchDecision: id });
          }}
          onNew={() => {
            setAnswered(acceptState);
            post(accept, { sendAck: "no", go: "yes", matchDecision: "new" });
          }}
          onCancel={() => setAnswered(acceptState)}
        />
      )}
    </div>
  );
}
