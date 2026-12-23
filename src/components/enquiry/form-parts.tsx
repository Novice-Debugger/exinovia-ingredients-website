"use client";

import { microcopy } from "@content/microcopy";
import { CircleAlert, Lock } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { FallbackContact } from "@/components/forms/fallback-contact";
import type { SubmissionStatus } from "@/components/forms/use-submission";
import { Icon } from "@/components/ui/icon";
import { defaultDialCode } from "@/config/enquiries";
import type { FieldErrors } from "@/lib/forms/fields";
import { cn } from "@/lib/utils";

/*
 * Form controls of the 2026 enquiry and contact pages: 50 px fields with 12 px corners, a teal
 * border and soft ring while focused, labels above.
 */

const box =
  "flex items-center rounded-xl border bg-canvas transition-[border-color,box-shadow] focus-within:border-teal focus-within:shadow-[0_0_0_3px_rgb(33_168_193/0.15)]";
const boxBorder = (invalid: boolean) => (invalid ? "border-danger" : "border-divider");
/** The control inside a box: the box shows the focus state. */
const bare =
  "min-w-0 flex-1 bg-transparent text-[15.5px] text-ink outline-none placeholder:text-ink-subtle";

export function Label({
  htmlFor,
  required,
  optional,
  as: Tag = "label",
  id,
  children,
}: {
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  as?: "label" | "legend";
  id?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      id={id}
      htmlFor={Tag === "label" ? htmlFor : undefined}
      className="mb-1.5 block text-[13.5px] font-semibold text-ink-soft"
    >
      {children}
      {required && (
        <span className="ml-1 text-[#c2410c]" aria-hidden="true">
          *
        </span>
      )}
      {optional && <span className="ml-1 font-medium text-ink-subtle">(optional)</span>}
    </Tag>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-[13.5px] font-medium text-danger">
      <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

interface FieldProps {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  className?: string;
}

/** Text, email or phone input. `dialCode` shows the dialling code in front, as on the design. */
export function TextField({
  id,
  label,
  required,
  optional,
  error,
  className,
  dialCode,
  ...input
}: FieldProps & { dialCode?: boolean } & Omit<ComponentProps<"input">, "id" | "required">) {
  return (
    <div className={className}>
      <Label htmlFor={id} required={required} optional={optional}>
        {label}
      </Label>
      <div className={cn(box, boxBorder(!!error), "h-[50px] px-3.5")}>
        {dialCode && (
          <span
            className="mr-2.5 border-r border-divider pr-2.5 text-[15px] font-semibold text-primary"
            aria-hidden="true"
          >
            {defaultDialCode}
          </span>
        )}
        <input
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={bare}
          {...input}
        />
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export function SelectField({
  id,
  label,
  required,
  optional,
  error,
  className,
  options,
  placeholder,
  ...select
}: FieldProps & {
  options: readonly string[];
  placeholder?: string;
} & Omit<ComponentProps<"select">, "id" | "required">) {
  return (
    <div className={className}>
      <Label htmlFor={id} required={required} optional={optional}>
        {label}
      </Label>
      <div className={cn(box, boxBorder(!!error), "relative h-[50px]")}>
        <select
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(bare, "h-full cursor-pointer appearance-none pr-10 pl-3.5")}
          {...select}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <Icon
          name="chevron-down"
          strokeWidth={2}
          className="pointer-events-none absolute right-3.5 size-4 text-ink-subtle"
        />
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/**
 * Multi-line field with a fixed height and no resize handle, as on the design. `fieldHeight` is the
 * whole box in px, border and padding included: 104 on the enquiry form (the default), 130 on the
 * contact form. Longer text scrolls inside the box.
 */
export function TextAreaField({
  id,
  label,
  required,
  optional,
  error,
  className,
  fieldHeight = 104,
  ...textarea
}: FieldProps & { fieldHeight?: number } & Omit<ComponentProps<"textarea">, "id" | "required">) {
  return (
    <div className={className}>
      <Label htmlFor={id} required={required} optional={optional}>
        {label}
      </Label>
      <div
        className={cn(box, boxBorder(!!error), "items-stretch px-3.5 py-3")}
        style={{ height: fieldHeight }}
      >
        <textarea
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(bare, "h-full resize-none text-[15px] leading-[1.5]")}
          {...textarea}
        />
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/** "I agree to be contacted": unticked until the customer ticks it. */
export function ConsentField({
  id,
  text,
  checked,
  onChange,
  error,
  className,
}: {
  id: string;
  text: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="flex cursor-pointer items-start gap-2.5 text-[13.5px] leading-[1.5] text-ink-muted"
      >
        <input
          id={id}
          type="checkbox"
          required
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-[18px] shrink-0 cursor-pointer accent-teal"
        />
        {text}
      </label>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/** Small reassurance beside the send button. */
export function PrivacyNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 text-[13px] font-medium text-ink-subtle",
        className,
      )}
    >
      <Lock className="size-3.5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

/** Server refusals and lost connections, announced as soon as they appear. */
export function SubmissionAlert({
  status,
  message,
  fieldErrors,
}: {
  status: SubmissionStatus;
  message: string | null;
  fieldErrors: FieldErrors;
}) {
  if (status === "error" && message) {
    return (
      <p className="flex gap-2 rounded-xl bg-danger-soft p-3.5 text-sm text-danger" role="alert">
        <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          {message}
          {!Object.keys(fieldErrors).length && <FallbackContact />}
        </span>
      </p>
    );
  }
  if (status === "uncertain") {
    return (
      <div className="flex gap-2 rounded-xl bg-surface-strong p-3.5 text-sm text-ink" role="alert">
        <CircleAlert className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <span>
          <strong className="block">{microcopy.uncertainTitle}</strong>
          {microcopy.uncertainBody}
        </span>
      </div>
    );
  }
  return null;
}

/** Adds the default dialling code to a number typed without one. */
export function withDialCode(phone: string | undefined): string | undefined {
  const value = phone?.trim();
  if (!value) return undefined;
  return value.startsWith("+") ? value : `${defaultDialCode} ${value.replace(/^0+/, "")}`;
}

/** Moves focus to the first field with an error once it is on screen. */
export function focusFirstInvalid(container: HTMLElement | null) {
  requestAnimationFrame(() => {
    const field = container?.querySelector<HTMLElement>("[aria-invalid='true']");
    if (!field) return;
    const target = field.tagName === "FIELDSET" ? field.querySelector<HTMLElement>("input") : field;
    target?.focus();
  });
}
