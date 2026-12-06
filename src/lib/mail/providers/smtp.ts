import type { Mailer } from "../types";

export interface SmtpOptions {
  host: string;
  port: number;
  user: string;
  password: string;
}

/**
 * SMTP mailer (works with Gmail using an App Password: host smtp.gmail.com, port 465).
 * nodemailer is imported lazily so it only loads when this provider is used.
 */
export function createSmtpMailer(options: SmtpOptions): Mailer {
  return {
    provider: "smtp",
    async send(message) {
      const { createTransport } = await import("nodemailer");
      const transport = createTransport({
        host: options.host,
        port: options.port,
        secure: options.port === 465,
        auth: { user: options.user, pass: options.password },
      });
      await transport.sendMail({
        from: message.from,
        to: message.to,
        replyTo: message.replyTo,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
    },
  };
}
