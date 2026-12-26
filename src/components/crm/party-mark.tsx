"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { markPartyAction } from "@/app/admin/email/actions";
import type { FormState } from "@/components/admin/action-form";
import type { MailParty } from "@/lib/crm/emails";
import { cn } from "@/lib/utils";
import { announce } from "./toast";

const choices: [MailParty, string][] = [
  ["buyer", "Buyer"],
  ["supplier", "Supplier"],
  ["manufacturer", "Manufacturer"],
];

/**
 * "This conversation is with a…": marks the whole email trail as buyer, supplier or manufacturer,
 * and (ticked by default) later emails with the same person, so the mail stays sorted.
 */
export function PartyMark({
  emailId,
  party,
  address,
}: {
  emailId: string;
  party?: MailParty;
  /** The other side's address, when there is one (not for mail between colleagues). */
  address?: string;
}) {
  const [future, setFuture] = useState(true);
  const [state, action, pending] = useActionState<FormState, FormData>(markPartyAction, {});
  useEffect(() => {
    if (state.ok && state.message) announce(state.message);
  }, [state]);

  const submit = (value: string) => {
    const data = new FormData();
    data.set("emailId", emailId);
    data.set("party", value);
    if (future && address) data.set("future", "yes");
    startTransition(() => action(data));
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px]">
      <span id={`party-${emailId}`} className="font-semibold text-crm-navy">
        This conversation is with a
      </span>
      <div
        role="group"
        aria-labelledby={`party-${emailId}`}
        className="inline-flex gap-1 rounded-full border border-crm-line p-0.5"
      >
        {choices.map(([value, label]) => (
          <button
            key={value}
            type="button"
            disabled={pending}
            aria-pressed={party === value}
            onClick={() => submit(party === value ? "clear" : value)}
            title={party === value ? "Click again to remove the mark" : undefined}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-60",
              party === value
                ? value === "buyer"
                  ? "bg-primary text-white"
                  : "bg-crm-teal text-white"
                : "text-crm-body hover:bg-crm-hover",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {address && (
        <label className="flex items-center gap-1.5 text-xs text-crm-muted">
          <input
            type="checkbox"
            checked={future}
            onChange={(e) => setFuture(e.target.checked)}
            className="size-4 accent-primary"
          />
          Also mark every email with {address}
        </label>
      )}
      {state.message && !state.ok && (
        <span role="alert" className="text-xs text-crm-red">
          {state.message}
        </span>
      )}
    </div>
  );
}
