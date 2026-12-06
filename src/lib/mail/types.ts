export interface MailMessage {
  to: string[];
  from: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
}

/** Anything that can deliver an email. Providers live in `./providers`. */
export interface Mailer {
  readonly provider: string;
  send(message: MailMessage): Promise<void>;
}
