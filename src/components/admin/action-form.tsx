"use client";

import { Check, Copy } from "lucide-react";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

/** What an admin server action returns: a message, and optionally a one-time secret to show. */
export interface FormState {
  ok?: boolean;
  message?: string;
  secret?: string;
}

/**
 * A form posting to a server action, with its message and a pending state on the submit button.
 * The fields are ordinary inputs passed as children.
 */
export function ActionForm({
  action,
  submitLabel,
  pendingLabel = "Saving…",
  children,
  className,
  buttonClassName,
  tone = "primary",
  reset = "always",
  id,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  submitLabel: string;
  pendingLabel?: string;
  children?: ReactNode;
  className?: string;
  buttonClassName?: string;
  tone?: "primary" | "quiet" | "danger";
  /**
   * When the fields are cleared: "always" (React's default for form actions), "on-success" (kept
   * when the action reports a problem, so nothing typed is lost) or "never" (edit forms).
   */
  reset?: "always" | "on-success" | "never";
  id?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (reset === "on-success" && state.ok) formRef.current?.reset();
  }, [state, reset]);
  // Submitting through onSubmit (instead of the action prop) stops React clearing the fields.
  const keep =
    reset === "always"
      ? undefined
      : (event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          startTransition(() => formAction(data));
        };
  return (
    <form
      ref={formRef}
      id={id}
      action={reset === "always" ? formAction : undefined}
      onSubmit={keep}
      // Before the page has loaded its scripts, never send the fields in the address.
      method={keep ? "post" : undefined}
      className={className}
    >
      {children}
      {state.message && (
        <div
          role={state.ok ? "status" : "alert"}
          className={cn(
            "mt-3 rounded-[10px] border px-3 py-2 text-sm",
            state.ok
              ? "border-accent/40 bg-accent-soft text-ink"
              : "border-danger/30 bg-danger-soft text-ink",
          )}
        >
          {state.message}
          {state.secret && <Secret value={state.secret} />}
        </div>
      )}
      <button
        type="submit"
        disabled={pending}
        className={cn(
          "mt-3 inline-flex h-10 items-center justify-center rounded-[10px] px-4 text-sm font-semibold transition-colors disabled:opacity-60",
          tone === "primary" && "bg-primary text-white hover:bg-primary-hover",
          tone === "quiet" && "border border-crm-line bg-canvas text-primary hover:border-primary",
          tone === "danger" && "border border-danger/40 bg-canvas text-danger hover:bg-danger-soft",
          buttonClassName,
        )}
      >
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}

function Secret({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="mt-2 flex items-center gap-2">
      <code className="rounded bg-canvas px-2 py-1 font-mono text-base tracking-wide text-ink select-all">
        {value}
      </code>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(value).then(() => setCopied(true));
        }}
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        {copied ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <Copy className="size-4" aria-hidden="true" />
        )}
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}

/** A labelled text input for admin forms. */
export function Field({
  label,
  name,
  type = "text",
  required = true,
  autoComplete,
  defaultValue,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  defaultValue?: string;
  hint?: string;
}) {
  return (
    <label className="mt-3 block first:mt-0">
      <span className="text-sm font-medium text-ink">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        className="mt-1 block h-10 w-full rounded-[10px] border border-crm-line bg-canvas px-3 text-[15px] text-ink outline-none focus:border-accent"
      />
      {hint && <span className="mt-1 block text-xs text-ink-subtle">{hint}</span>}
    </label>
  );
}
