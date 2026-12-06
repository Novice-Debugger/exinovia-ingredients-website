import { z } from "zod";
import { contactFormFields, HONEYPOT_FIELD } from "@/config/forms";
import { quoteConfig } from "@/config/quote";
import { buildFieldsSchema, issuesToFieldErrors } from "@/lib/forms/fields";
import type { SubmissionResult } from "@/lib/forms/submission";
import type { Mailer } from "@/lib/mail";
import { formatTimestamp, renderEmailLayout } from "@/lib/mail/render";
import { customerRows } from "@/lib/quote/email";

export const contactMessageSchema = z.object({
  fields: buildFieldsSchema(contactFormFields),
  [HONEYPOT_FIELD]: z.string().optional(),
});

export interface ContactServiceDeps {
  mailer: Mailer;
  mail: { from: string; recipients: string[] };
  companyName: string;
  now?: () => Date;
}

export async function submitContactMessage(
  input: unknown,
  deps: ContactServiceDeps,
): Promise<SubmissionResult> {
  const parsed = contactMessageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: "invalid", fieldErrors: issuesToFieldErrors(parsed.error.issues) };
  }
  if (parsed.data[HONEYPOT_FIELD]) return { ok: true };

  const values = parsed.data.fields;
  const submitted = formatTimestamp(deps.now?.() ?? new Date(), quoteConfig.timeZone);
  const rows = customerRows(contactFormFields, values);
  const subject = `Website enquiry: ${values.subject || values.name}`;

  await deps.mailer.send({
    to: deps.mail.recipients,
    from: deps.mail.from,
    replyTo: values.email,
    subject,
    html: renderEmailLayout({
      title: "New website enquiry",
      intro: `Received ${submitted} via the ${deps.companyName} contact form.`,
      sections: [{ heading: "Message", rows }],
      footer: "Reply to this email to respond directly.",
    }),
    text: [`New website enquiry (${submitted})`, "", ...rows.map(([l, v]) => `${l}: ${v}`)].join(
      "\n",
    ),
  });

  return { ok: true };
}
