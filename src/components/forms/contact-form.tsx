"use client";

import { CircleAlert, CircleCheck, LoaderCircle, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { contactFormFields, HONEYPOT_FIELD } from "@/config/forms";
import { buildFieldsSchema, issuesToFieldErrors } from "@/lib/forms/fields";
import { FallbackContact } from "./fallback-contact";
import { FormFields, HoneypotField, type FormValues } from "./form-fields";
import { useSubmission } from "./use-submission";

const schema = buildFieldsSchema(contactFormFields);

export function ContactForm() {
  const [values, setValues] = useState<FormValues>({});
  const [honeypot, setHoneypot] = useState("");
  const { status, message, fieldErrors, setFieldErrors, submit } =
    useSubmission("/api/contact-messages");

  if (status === "success") {
    return (
      <div className="rounded-card border border-success/30 bg-success-soft p-6" role="status">
        <CircleCheck className="size-8 text-success" aria-hidden="true" />
        <h3 className="mt-3 text-lg font-semibold text-ink">Thanks, your message is on its way</h3>
        <p className="mt-1 text-sm text-ink-muted">We&apos;ll get back to you soon.</p>
      </div>
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const check = schema.safeParse(values);
    if (!check.success) {
      setFieldErrors(
        Object.fromEntries(
          Object.entries(issuesToFieldErrors(check.error.issues)).map(([k, v]) => [
            `fields.${k}`,
            v,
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
        fields={contactFormFields}
        values={values}
        errors={fieldErrors}
        errorPrefix="fields."
        idPrefix="contact"
        onChange={(name, value) => setValues((prev) => ({ ...prev, [name]: value }))}
      />
      <HoneypotField value={honeypot} onChange={setHoneypot} />
      {status === "error" && message && (
        <p className="flex gap-2 rounded-lg bg-danger-soft p-3 text-sm text-danger" role="alert">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            {message}
            <FallbackContact />
          </span>
        </p>
      )}
      <Button type="submit" size="lg" disabled={status === "submitting"}>
        {status === "submitting" ? (
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="size-5" aria-hidden="true" />
        )}
        Send message
      </Button>
    </form>
  );
}
