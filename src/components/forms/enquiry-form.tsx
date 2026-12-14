"use client";

import { CircleAlert, CircleCheck, LoaderCircle, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { enquiryForms, HONEYPOT_FIELD, type EnquiryFormId } from "@/config/forms";
import { buildFieldsSchema, issuesToFieldErrors } from "@/lib/forms/fields";
import { FallbackContact } from "./fallback-contact";
import { FormFields, HoneypotField, type FormValues } from "./form-fields";
import { useSubmission } from "./use-submission";

/** Renders any config-defined enquiry form (contact, custom sourcing…) and posts it to its endpoint. */
export function EnquiryForm({ formId }: { formId: EnquiryFormId }) {
  const form = enquiryForms[formId];
  const [values, setValues] = useState<FormValues>({});
  const [honeypot, setHoneypot] = useState("");
  const { status, message, fieldErrors, setFieldErrors, submit } = useSubmission(
    `/api/enquiries/${form.id}`,
  );

  if (status === "success") {
    return (
      <div className="rounded-card border border-success/30 bg-success-soft p-6" role="status">
        <CircleCheck className="size-8 text-success" aria-hidden="true" />
        <h3 className="mt-3 text-lg font-semibold text-ink">{form.successTitle}</h3>
        <p className="mt-1 text-sm text-ink-muted">{form.successBody}</p>
      </div>
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const check = buildFieldsSchema(form.fields).safeParse(values);
    if (!check.success) {
      setFieldErrors(
        Object.fromEntries(
          Object.entries(issuesToFieldErrors(check.error.issues)).map(([key, value]) => [
            `fields.${key}`,
            value,
          ]),
        ),
      );
      return;
    }
    await submit({ fields: values, [HONEYPOT_FIELD]: honeypot });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative space-y-5">
      <FormFields
        fields={form.fields}
        values={values}
        errors={fieldErrors}
        errorPrefix="fields."
        idPrefix={form.id}
        onChange={(name, value) => setValues((prev) => ({ ...prev, [name]: value }))}
      />
      <HoneypotField value={honeypot} onChange={setHoneypot} />
      {status === "error" && message && (
        <p className="flex gap-2 rounded-lg bg-danger-soft p-3 text-sm text-danger" role="alert">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            {message}
            {!Object.keys(fieldErrors).length && <FallbackContact />}
          </span>
        </p>
      )}
      <Button type="submit" size="lg" disabled={status === "submitting"}>
        {status === "submitting" ? (
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="size-5" aria-hidden="true" />
        )}
        {form.submitLabel}
      </Button>
    </form>
  );
}
