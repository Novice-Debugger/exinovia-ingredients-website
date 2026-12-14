"use client";

import { controlStyles } from "@/components/ui/form-controls";
import { HONEYPOT_FIELD } from "@/config/enquiries";
import { CHECKBOX_SEPARATOR, type FieldDefinition, type FieldErrors } from "@/lib/forms/fields";
import { cn } from "@/lib/utils";

export type FormValues = Record<string, string>;

const labelClass = "text-ink mb-1.5 block text-sm font-medium";

function RequiredMark() {
  return (
    <span className="ml-0.5 text-danger" aria-hidden="true">
      *
    </span>
  );
}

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
    <div className="grid gap-4 @md:grid-cols-2">
      {fields.map((field) => {
        const id = `${idPrefix}-${field.name}`;
        const error = errors[`${errorPrefix}${field.name}`];
        const describedBy = error ? `${id}-error` : field.helpText ? `${id}-help` : undefined;
        const value = values[field.name] ?? "";
        const common = {
          id,
          name: field.name,
          value,
          required: field.required,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy,
          autoComplete: field.autoComplete,
        } as const;
        const feedback = error ? (
          <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
            {error}
          </p>
        ) : (
          field.helpText && (
            <p id={`${id}-help`} className="mt-1.5 text-xs text-ink-subtle">
              {field.helpText}
            </p>
          )
        );

        if (field.type === "checkboxes") {
          const selected = value ? value.split(CHECKBOX_SEPARATOR) : [];
          const toggle = (option: string, checked: boolean) => {
            const next = checked
              ? [...selected, option]
              : selected.filter((item) => item !== option);
            onChange(
              field.name,
              field.options.filter((o) => next.includes(o)).join(CHECKBOX_SEPARATOR),
            );
          };
          return (
            <fieldset
              key={field.name}
              aria-describedby={describedBy}
              aria-invalid={error ? true : undefined}
              className="@md:col-span-2"
            >
              <legend className={labelClass}>
                {field.label}
                {field.required && <RequiredMark />}
              </legend>
              <div className="grid gap-2 @md:grid-cols-2">
                {field.options.map((option, index) => (
                  <label
                    key={option}
                    htmlFor={`${id}-${index}`}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line-strong px-3 py-2.5 text-sm hover:border-primary/40"
                  >
                    <input
                      id={`${id}-${index}`}
                      type="checkbox"
                      checked={selected.includes(option)}
                      onChange={(e) => toggle(option, e.target.checked)}
                      className="mt-0.5 size-4 accent-primary"
                    />
                    <span className="text-ink">{option}</span>
                  </label>
                ))}
              </div>
              {feedback}
            </fieldset>
          );
        }

        return (
          <div
            key={field.name}
            className={cn(field.width === "half" ? "@md:col-span-1" : "@md:col-span-2")}
          >
            <label htmlFor={id} className={labelClass}>
              {field.label}
              {field.required && <RequiredMark />}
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
            {feedback}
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
