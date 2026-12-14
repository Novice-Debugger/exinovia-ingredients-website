import { z } from "zod";
import { HONEYPOT_FIELD, type EnquiryFormDefinition } from "@/config/forms";
import { quoteConfig } from "@/config/quote";
import { buildFieldsSchema, issuesToFieldErrors } from "@/lib/forms/fields";
import type { SubmissionResult } from "@/lib/forms/submission";
import type { Mailer } from "@/lib/mail";
import { formatTimestamp, renderEmailLayout } from "@/lib/mail/render";
import { customerRows } from "@/lib/quote/email";

export interface EnquiryServiceDeps {
  mailer: Mailer;
  mail: { from: string; recipients: string[] };
  companyName: string;
  now?: () => Date;
}

const schemas = new Map<
  string,
  z.ZodType<{ fields: Record<string, string | undefined>; website?: string }>
>();

/** Request body schema for a form: `{ fields: {...}, website?: "" }`. Built once per form. */
export function enquirySchema(form: EnquiryFormDefinition) {
  let schema = schemas.get(form.id);
  if (!schema) {
    schema = z.object({
      fields: buildFieldsSchema(form.fields),
      [HONEYPOT_FIELD]: z.string().optional(),
    });
    schemas.set(form.id, schema);
  }
  return schema;
}

/** Validates a config-defined enquiry form and emails it to the team (customer as reply-to). */
export async function submitEnquiry(
  form: EnquiryFormDefinition,
  input: unknown,
  deps: EnquiryServiceDeps,
): Promise<SubmissionResult> {
  const parsed = enquirySchema(form).safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: "invalid", fieldErrors: issuesToFieldErrors(parsed.error.issues) };
  }
  if (parsed.data[HONEYPOT_FIELD]) return { ok: true };

  const values = parsed.data.fields;
  const submitted = formatTimestamp(deps.now?.() ?? new Date(), quoteConfig.timeZone);
  const rows = customerRows(form.fields, values);

  await deps.mailer.send({
    to: deps.mail.recipients,
    from: deps.mail.from,
    replyTo: values.email,
    subject: form.subject(values),
    html: renderEmailLayout({
      title: form.emailTitle,
      intro: `Received ${submitted} via the ${deps.companyName} website.`,
      sections: [{ heading: "Details", rows }],
      footer: "Reply to this email to respond directly.",
    }),
    text: [
      `${form.emailTitle} (${submitted})`,
      "",
      ...rows.map(([label, value]) => `${label}: ${value}`),
    ].join("\n"),
  });

  return { ok: true };
}
