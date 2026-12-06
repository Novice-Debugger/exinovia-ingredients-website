"use client";

import { controlStyles } from "@/components/ui/form-controls";
import { HONEYPOT_FIELD } from "@/config/forms";
import type { FieldDefinition, FieldErrors } from "@/lib/forms/fields";
import { cn } from "@/lib/utils";

export type FormValues = Record<string, string>;

/** Renders inputs for config-defined fields. Errors are keyed `${errorPrefix}${field.name}`. */
export function FormFields({
  fields,
  values,
  errors,
  onChange,
  idPrefix,
  errorPrefix = "",
}: {
  fields: readonly FieldDefinition[];
  values: FormValues;
  errors: FieldErrors;
  onChange: (name: string, value: string) => void;
  idPrefix: string;
  errorPrefix?: string;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const id = `${idPrefix}-${field.name}`;
        const error = errors[`${errorPrefix}${field.name}`];
        const describedBy = error ? `${id}-error` : field.helpText ? `${id}-help` : undefined;
        const common = {
          id,
          name: field.name,
          value: values[field.name] ?? "",
          required: field.required,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy,
          autoComplete: field.autoComplete,
        } as const;

        return (
          <div
            key={field.name}
            className={cn(field.width === "half" ? "sm:col-span-1" : "sm:col-span-2")}
          >
            <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
              {field.label}
              {field.required && (
                <span className="ml-0.5 text-danger" aria-hidden="true">
                  *
                </span>
              )}
            </label>
            {field.type === "textarea" ? (
              <textarea
                {...common}
                rows={4}
                maxLength={field.maxLength ?? 2000}
                placeholder={field.placeholder}
                onChange={(e) => onChange(field.name, e.target.value)}
                className={controlStyles(!!error, "w-full py-2.5")}
              />
            ) : field.type === "select" ? (
              <select
                {...common}
                onChange={(e) => onChange(field.name, e.target.value)}
                className={controlStyles(!!error, "h-11 w-full")}
              >
                <option value="">{field.placeholder ?? "Select…"}</option>
                {field.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : (
              <input
                {...common}
                type={field.type}
                maxLength={field.maxLength ?? 200}
                placeholder={field.placeholder}
                onChange={(e) => onChange(field.name, e.target.value)}
                className={controlStyles(!!error, "h-11 w-full")}
              />
            )}
            {error ? (
              <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
                {error}
              </p>
            ) : (
              field.helpText && (
                <p id={`${id}-help`} className="mt-1.5 text-xs text-ink-subtle">
                  {field.helpText}
                </p>
              )
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Off-screen field that humans never see. Bots that fill it are ignored by the API. */
export function HoneypotField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
      <label>
        Leave this empty
        <input
          type="text"
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
