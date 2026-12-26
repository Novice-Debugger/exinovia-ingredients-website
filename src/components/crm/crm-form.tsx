"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";
import type { FormState } from "@/components/admin/action-form";
import { cn } from "@/lib/utils";
import { MatchDialog, useMatchedSubmit, type MatchState } from "./match-dialog";
import { announce } from "./toast";
import { btn } from "./ui";

type Action = (state: MatchState, data: FormData) => Promise<MatchState>;

/** Confirmations go to the shared toast, so they show even when the form leaves the page. */
const withToast =
  (action: Action): Action =>
  async (state, data) => {
    const result = await action(state, data);
    if (result.ok && result.message) announce(result.message);
    return result;
  };

/**
 * A form posting to a server action, with a pending submit button and the action's message.
 * Fields are kept when the action reports a problem, so nothing typed is lost. Problems show under
 * the form; confirmations show in the toast.
 */
export function CrmForm({
  action,
  submitLabel,
  pendingLabel = "Saving…",
  children,
  className,
  tone = "primary",
  small,
  actions,
  resetOnSuccess = false,
  id,
  inline = false,
  matchNoun,
}: {
  action: Action;
  submitLabel: string;
  pendingLabel?: string;
  children?: ReactNode;
  className?: string;
  tone?: "primary" | "outline" | "danger";
  small?: boolean;
  /** Extra buttons or links shown next to the submit button. */
  actions?: ReactNode;
  resetOnSuccess?: boolean;
  id?: string;
  /** Button on the same line as the fields (for one-line forms). */
  inline?: boolean;
  /** The action may answer with suppliers or customers the entry probably is: ask in a pop-up. */
  matchNoun?: "supplier" | "customer";
}) {
  const [state, formAction, pending] = useActionState(withToast(action), {} as MatchState);
  const match = useMatchedSubmit(formAction);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (submitter?.name) data.set(submitter.name, submitter.value);
    match.submit(data);
  };
  return (
    <form
      ref={ref}
      id={id}
      method="post"
      onSubmit={submit}
      className={cn(inline && "flex flex-wrap items-end gap-2", className)}
    >
      {children}
      {matchNoun && match.isOpen(state) && (
        <MatchDialog
          matches={state.matches!}
          noun={matchNoun}
          addLabel={`Add to this ${matchNoun}`}
          onAdd={(id) => match.choose(id, state)}
          onNew={() => match.choose("new", state)}
          onCancel={() => match.dismiss(state)}
        />
      )}
      <div className={cn("flex flex-wrap items-center gap-2", !inline && "mt-3")}>
        <button
          type="submit"
          disabled={pending}
          className={cn(btn.base, btn[tone], small && btn.small)}
        >
          {pending ? pendingLabel : submitLabel}
        </button>
        {actions}
      </div>
      {state.message && !state.ok && (
        <p
          role="alert"
          className={cn(
            "mt-2 rounded-[10px] bg-crm-red-soft px-3 py-2 text-[13px] text-crm-red",
            inline && "basis-full",
          )}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}

/** A one-click button posting to a server action (e.g. tick a step), with a pending state. */
export function ActionButton({
  action,
  fields,
  children,
  className,
  pendingLabel,
  title,
  ariaPressed,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  fields: Record<string, string>;
  children: ReactNode;
  className?: string;
  pendingLabel?: string;
  title?: string;
  ariaPressed?: boolean;
}) {
  const [state, formAction, pending] = useActionState(withToast(action), {});
  return (
    <form
      method="post"
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(() => formAction(new FormData(event.currentTarget)));
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type="submit"
        disabled={pending}
        className={className}
        title={title}
        aria-pressed={ariaPressed}
      >
        {pending && pendingLabel ? pendingLabel : children}
      </button>
      {state.message && !state.ok && (
        <span role="alert" className="text-xs text-crm-red">
          {state.message}
        </span>
      )}
    </form>
  );
}
