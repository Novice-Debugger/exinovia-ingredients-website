export interface MailAttachment {
  filename: string;
  content: Uint8Array;
  contentType: string;
}

export interface MailMessage {
  to: string[];
  cc?: string[];
  from: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  attachments?: MailAttachment[];
  /** RFC 5322 Message-ID, e.g. "<abc@exinovia.com>", so replies can be matched to this email. */
  messageId?: string;
  /** Replying in a thread: the Message-ID being answered, and the chain before it. */
  inReplyTo?: string;
  references?: string[];
  /** Gmail only: keep the reply in this conversation. */
  threadId?: string;
}

/** What a provider knows about the sent email (Gmail returns its own ids). */
export interface SentMail {
  id?: string;
  threadId?: string;
}

/** Anything that can deliver an email. Providers live in `./providers`. */
export interface Mailer {
  readonly provider: string;
  send(message: MailMessage): Promise<SentMail | void>;
}
