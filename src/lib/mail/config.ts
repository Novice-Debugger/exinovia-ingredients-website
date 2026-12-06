import { z } from "zod";

/**
 * Mail settings come from environment variables (see `.env.example`) and are read lazily at
 * request time, so a missing variable never breaks `next build`.
 */

export class MailConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MailConfigError";
  }
}

const emailList = z
  .string({ error: "NOTIFY_EMAIL_TO is required" })
  .transform((value) =>
    value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean),
  )
  .pipe(z.array(z.email({ error: "NOTIFY_EMAIL_TO must contain valid email addresses" })).min(1));

const required = (name: string) =>
  z
    .string({ error: `${name} is required` })
    .trim()
    .min(1, `${name} is required`);

const providerSchema = z.discriminatedUnion("MAIL_PROVIDER", [
  z.object({ MAIL_PROVIDER: z.literal("console") }),
  z.object({
    MAIL_PROVIDER: z.literal("smtp"),
    SMTP_HOST: required("SMTP_HOST"),
    SMTP_PORT: z.coerce.number().int().positive().default(465),
    SMTP_USER: required("SMTP_USER"),
    SMTP_PASSWORD: required("SMTP_PASSWORD"),
  }),
  z.object({
    MAIL_PROVIDER: z.literal("resend"),
    RESEND_API_KEY: required("RESEND_API_KEY"),
  }),
]);

export type ProviderSettings = z.output<typeof providerSchema>;

export interface MailSettings {
  provider: ProviderSettings;
  from: string;
  recipients: string[];
}

type Env = Record<string, string | undefined>;

export function readMailSettings(env: Env = process.env): MailSettings {
  const providerName =
    env.MAIL_PROVIDER?.trim() || (env.NODE_ENV === "production" ? "" : "console");
  if (!providerName) {
    throw new MailConfigError("MAIL_PROVIDER is not set. Use smtp or resend in production.");
  }
  if (
    providerName === "console" &&
    env.NODE_ENV === "production" &&
    env.ALLOW_CONSOLE_MAIL !== "true"
  ) {
    throw new MailConfigError(
      "MAIL_PROVIDER=console would drop real enquiries in production. Configure smtp or resend.",
    );
  }

  const provider = providerSchema.safeParse({ ...env, MAIL_PROVIDER: providerName });
  if (!provider.success) {
    throw new MailConfigError(provider.error.issues.map((i) => i.message).join("; "));
  }

  const isConsole = provider.data.MAIL_PROVIDER === "console";
  const recipients = emailList.safeParse(
    env.NOTIFY_EMAIL_TO ?? (isConsole ? "dev@localhost.test" : undefined),
  );
  if (!recipients.success) {
    throw new MailConfigError(recipients.error.issues.map((i) => i.message).join("; "));
  }

  const from = env.MAIL_FROM?.trim() || (isConsole ? "Website <dev@localhost.test>" : "");
  if (!from) throw new MailConfigError("MAIL_FROM is required");

  return { provider: provider.data, from, recipients: recipients.data };
}
