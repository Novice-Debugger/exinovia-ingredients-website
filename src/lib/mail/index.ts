import type { ProviderSettings } from "./config";
import { createConsoleMailer } from "./providers/console";
import { createResendMailer } from "./providers/resend";
import { createSmtpMailer } from "./providers/smtp";
import type { Mailer } from "./types";

export { MailConfigError, readMailSettings, type MailSettings } from "./config";
export type { Mailer, MailAttachment, MailMessage, SentMail } from "./types";

export function createMailer(settings: ProviderSettings): Mailer {
  switch (settings.MAIL_PROVIDER) {
    case "console":
      return createConsoleMailer();
    case "smtp":
      return createSmtpMailer({
        host: settings.SMTP_HOST,
        port: settings.SMTP_PORT,
        user: settings.SMTP_USER,
        password: settings.SMTP_PASSWORD,
      });
    case "resend":
      return createResendMailer({ apiKey: settings.RESEND_API_KEY });
  }
}
