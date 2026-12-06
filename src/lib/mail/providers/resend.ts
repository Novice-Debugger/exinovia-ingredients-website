import type { Mailer } from "../types";

/** Resend (https://resend.com) via its HTTP API; no SDK dependency needed. */
export function createResendMailer(
  options: { apiKey: string },
  fetchImpl: typeof fetch = fetch,
): Mailer {
  return {
    provider: "resend",
    async send(message) {
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${options.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: message.from,
          to: message.to,
          reply_to: message.replyTo,
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(`Resend responded ${response.status}: ${detail.slice(0, 300)}`);
      }
    },
  };
}
