"use client";

import { startTransition, useActionState, useState, useSyncExternalStore } from "react";
import type { FormState } from "@/components/admin/action-form";
import { cn } from "@/lib/utils";
import { announce } from "../toast";
import { btn } from "../ui";

const boxes = (formId: string) => [
  ...document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][form="${formId}"]`),
];

const subscribe = (onChange: () => void) => {
  document.addEventListener("change", onChange);
  return () => document.removeEventListener("change", onChange);
};

/** How many of the row checkboxes for `formId` are ticked, and how many there are. */
function useChecked(formId: string) {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => {
      const all = boxes(formId);
      return `${all.filter((b) => b.checked).length}/${all.length}`;
    },
    () => "0/0",
  );
  const [count, total] = snapshot.split("/").map(Number) as [number, number];
  return { count, total };
}

/** Ticks or clears every row checkbox that belongs to `formId`. */
export function SelectAll({ formId, label }: { formId: string; label: string }) {
  const { count, total } = useChecked(formId);
  return (
    <input
      type="checkbox"
      aria-label={label}
      className="size-4 align-middle"
      checked={total > 0 && count === total}
      onChange={(event) => {
        for (const box of boxes(formId)) box.checked = event.target.checked;
        document.dispatchEvent(new Event("change"));
      }}
    />
  );
}

/**
 * The form that row checkboxes (`form={formId}`) belong to: shows how many are ticked and runs the
 * action on them after a confirmation.
 */
export function SelectionBar({
  formId,
  action,
  verb,
  noun,
  confirmText,
  tone = "danger",
}: {
  formId: string;
  action: (state: FormState, data: FormData) => Promise<FormState>;
  verb: string;
  noun: [string, string];
  /** Question asked before running, singular and plural; {n} is the count. */
  confirmText: [string, string];
  tone?: "danger" | "outline";
}) {
  const { count } = useChecked(formId);
  const [confirming, setConfirming] = useState(false);
  const [state, run, pending] = useActionState(async (prev: FormState, data: FormData) => {
    const result = await action(prev, data);
    setConfirming(false);
    if (result.ok) {
      if (result.message) announce(result.message);
      for (const box of boxes(formId)) box.checked = false;
      document.dispatchEvent(new Event("change"));
    }
    return result;
  }, {} as FormState);
  const label = `${count} ${count === 1 ? noun[0] : noun[1]} selected`;
  return (
    <form
      id={formId}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => run(data));
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <span className="text-[13px] text-crm-muted" aria-live="polite">
        {label}
      </span>
      {confirming ? (
        <>
          <span className="text-[13px] text-crm-body">
            {confirmText[count === 1 ? 0 : 1].replace("{n}", String(count))}
          </span>
          <button type="submit" disabled={pending} className={cn(btn.base, btn.small, btn[tone])}>
            {pending ? "Working…" : `Yes, ${verb.toLowerCase()}`}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className={cn(btn.base, btn.small, btn.quiet)}
          >
            Cancel
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={count === 0}
          onClick={() => setConfirming(true)}
          className={cn(btn.base, btn.small, btn[tone])}
        >
          {verb}
        </button>
      )}
      {state.ok === false && state.message && (
        <span role="alert" className="text-xs text-crm-red">
          {state.message}
        </span>
      )}
    </form>
  );
}
