import { z } from "zod";

/**
 * Config-driven form fields. Forms are declared as data in `src/config/forms.ts`; the same
 * definitions render the inputs (`<FormFields>`) and build the zod schema used on both client
 * and server, so adding or changing a field is a one-place edit.
 */

interface BaseField {
  /** Key in the submitted payload. Use camelCase. */
  name: string;
  label: string;
  required?: boolean;
  /** Message when a required field is empty. Defaults to "<label> is required". */
  requiredMessage?: string;
  placeholder?: string;
  helpText?: string;
  autoComplete?: string;
  maxLength?: number;
  /** Layout hint: half-width fields sit side by side on larger screens. */
  width?: "full" | "half";
  /** Enquiries only: omit this field when the enquiry already carries a product context. */
  omitWithProduct?: boolean;
}

export interface InputField extends BaseField {
  type: "text" | "email" | "tel" | "textarea";
  /** Extra validation, e.g. a GSTIN format. `regex` is a JavaScript RegExp source string. */
  pattern?: { regex: string; message: string };
}

export interface SelectField extends BaseField {
  type: "select";
  options: string[];
}

/** Several choices; the submitted value is the selected options joined by CHECKBOX_SEPARATOR. */
export interface CheckboxesField extends BaseField {
  type: "checkboxes";
  options: string[];
}

export type FieldDefinition = InputField | SelectField | CheckboxesField;

export const CHECKBOX_SEPARATOR = "; ";

export type FieldValues = Record<string, string | undefined>;

const PHONE_PATTERN = /^\+?[0-9][0-9 ()-]{6,19}$/;

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

function fieldSchema(field: FieldDefinition) {
  const max = field.maxLength ?? (field.type === "textarea" ? 2000 : 200);
  let schema: z.ZodType<string> = z
    .string({ error: field.requiredMessage ?? `${field.label} is required` })
    .trim()
    .max(max, `${field.label} must be at most ${max} characters`);

  switch (field.type) {
    case "email":
      schema = schema.pipe(z.email({ error: "Enter a valid email address" }));
      break;
    case "tel":
      schema = schema.refine((v) => PHONE_PATTERN.test(v), "Enter a valid phone number");
      break;
    case "select": {
      const options = field.options;
      schema = schema.refine((v) => options.includes(v), "Choose one of the options");
      break;
    }
    case "checkboxes": {
      const options = field.options;
      schema = schema.refine(
        (v) => v.split(CHECKBOX_SEPARATOR).every((part) => options.includes(part)),
        "Choose from the listed options",
      );
      break;
    }
  }

  if ("pattern" in field && field.pattern) {
    const regex = new RegExp(field.pattern.regex);
    schema = schema.refine((v) => regex.test(v), field.pattern.message);
  }

  return z.preprocess(emptyToUndefined, field.required ? schema : schema.optional());
}

export function buildFieldsSchema(fields: readonly FieldDefinition[]) {
  const shape: Record<string, z.ZodType<string | undefined>> = {};
  for (const field of fields) shape[field.name] = fieldSchema(field);
  return z.object(shape);
}

/** Map of dotted field path → first error message, convenient for rendering. */
export type FieldErrors = Record<string, string>;

export function issuesToFieldErrors(issues: readonly z.core.$ZodIssue[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".") || "_form";
    errors[key] ??= issue.message;
  }
  return errors;
}
