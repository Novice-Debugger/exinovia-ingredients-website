"use client";

import { Building2, X } from "lucide-react";
import { startTransition, useEffect, useId, useRef, useState } from "react";
import type { CompanyMatch } from "@/lib/crm/contacts";
import { cn } from "@/lib/utils";
import { btn } from "./ui";

/** What a create action returns when the new entry probably is a company already here. */
export interface MatchState {
  ok?: boolean;
  message?: string;
  matches?: CompanyMatch[];
}

/**
 * Probably already here: a pop-up listing the suppliers or customers the new entry matches, to
 * add it to one of them (details filled in, nothing overwritten) or create a new one anyway.
 */
export function MatchDialog({
  matches,
  noun,
  onAdd,
  onNew,
  onCancel,
  addLabel = "Add to this",
}: {
  matches: CompanyMatch[];
  noun: "supplier" | "customer";
  onAdd: (id: string) => void;
  onNew: () => void;
  onCancel: () => void;
  addLabel?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const strong = matches.some((m) => m.strong);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(560px,calc(100vw-24px))] rounded-[16px] bg-canvas p-0 text-ink shadow-2xl backdrop:bg-[#0f2342]/50"
    >
      <div className="flex items-start gap-3 border-b border-crm-line px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-display text-lg font-bold text-crm-navy">
            {strong ? `This ${noun} may already be here` : `A similar ${noun} is already here`}
          </h2>
          <p className="mt-0.5 text-[13px] text-crm-muted">
            Add it to the {noun} below, or create a new one if it is a different company. Adding
            fills in blank details only; nothing saved is changed.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-[9px] border border-crm-line hover:bg-crm-hover"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <ul className="max-h-[50dvh] space-y-2 overflow-y-auto px-5 py-4">
        {matches.map((m) => (
          <li
            key={m.id}
            className={cn(
              "flex flex-wrap items-center gap-3 rounded-[12px] border p-3",
              m.strong ? "border-crm-amber-edge/60 bg-crm-amber-soft" : "border-crm-line",
            )}
          >
            <Building2 aria-hidden="true" className="size-5 shrink-0 text-crm-navy" />
            <div className="min-w-0 flex-1">
              <a
                href={`/admin/${noun === "supplier" ? "suppliers" : "customers"}/${m.id}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-ink underline-offset-2 hover:underline"
              >
                {m.name}
              </a>
              {m.detail && <p className="truncate text-xs text-crm-muted">{m.detail}</p>}
              <p className="mt-0.5 text-xs font-semibold text-crm-amber">
                {m.strong ? "Strong match" : "Possible match"}: {m.reasons.join(", ")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAdd(m.id)}
              className={cn(btn.base, btn.primary, btn.small)}
            >
              {addLabel}
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-end gap-2 border-t border-crm-line px-5 py-3">
        <button type="button" onClick={onCancel} className={cn(btn.base, btn.quiet, btn.small)}>
          Go back
        </button>
        <button type="button" onClick={onNew} className={cn(btn.base, btn.outline, btn.small)}>
          Create a new {noun} anyway
        </button>
      </div>
    </dialog>
  );
}

/**
 * Wires a form's action to the match check: the first submit asks the server; if it returns
 * matches, the dialog opens, and the choice re-sends the same form with `matchDecision` set to
 * the chosen company's id or "new".
 */
export function useMatchedSubmit(action: (data: FormData) => void) {
  const last = useRef<FormData | null>(null);
  const [dismissed, setDismissed] = useState<object | null>(null);
  return {
    submit(data: FormData) {
      data.delete("matchDecision");
      last.current = data;
      setDismissed(null);
      startTransition(() => action(data));
    },
    choose(decision: string, state: object) {
      const data = last.current;
      if (!data) return;
      setDismissed(state);
      data.set("matchDecision", decision);
      startTransition(() => action(data));
    },
    /** Hide the dialog for this state object until the next submit. */
    dismiss(state: object) {
      setDismissed(state);
    },
    isOpen(state: MatchState) {
      return Boolean(state.matches?.length) && dismissed !== state;
    },
  };
}
