"use client";

import { useActionState, useState } from "react";
import { publishCatalogueAction } from "@/app/admin/catalogue/actions";
import type { FormState } from "@/components/admin/action-form";
import { cn } from "@/lib/utils";
import { announce } from "../toast";
import { btn } from "../ui";

type State = FormState & { problems?: string[] };

/** "Make it live on website", with a confirmation step and the publish result. */
export function PublishPanel({
  changes,
  summary,
  blocked,
}: {
  changes: number;
  summary: string;
  /** A publish is still going live. */
  blocked: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(async () => {
    const result = (await publishCatalogueAction()) as State;
    setConfirming(false);
    if (result.ok && result.message) announce(result.message);
    return result;
  }, {} as State);
  const disabled = changes === 0 || blocked || pending;

  return (
    <div className="flex flex-col items-end gap-2">
      {confirming ? (
        <form action={action} className="flex flex-wrap items-center justify-end gap-2">
          <span className="text-sm text-crm-body">Publish {summary} to the website?</span>
          <button type="submit" disabled={pending} className={cn(btn.base, btn.primary)}>
            {pending ? "Publishing…" : "Yes, make it live"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirming(false)}
            className={cn(btn.base, btn.quiet)}
          >
            Cancel
          </button>
        </form>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setConfirming(true)}
          className={cn(btn.base, btn.primary)}
        >
          Make it live on website
        </button>
      )}
      <p className="text-xs text-crm-muted">
        {blocked
          ? "Waiting for the last update to go live."
          : changes === 0
            ? "No unpublished changes."
            : `${changes} unpublished change${changes === 1 ? "" : "s"}.`}
      </p>
      {state.ok === false && state.message && (
        <div
          role="alert"
          className="max-w-xl rounded-[10px] border border-crm-red/30 bg-crm-red-soft px-3 py-2 text-sm text-ink"
        >
          {state.problems && state.problems.length > 0 ? (
            <>
              <p className="font-semibold">
                Not published. Fix {state.problems.length === 1 ? "this" : "these"} first:
              </p>
              <ul className="mt-1 list-disc pl-5">
                {state.problems.slice(0, 20).map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </>
          ) : (
            state.message
          )}
        </div>
      )}
    </div>
  );
}
