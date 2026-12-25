import type { Mailer } from "../types";

/** Resend (https://resend.com) via its HTTP API; no SDK dependency needed. */
export function createResendMailer(
  options: { apiKey: string },
  fetchImpl: typeof fetch = fetch,
): Mailer {
  return {
    provider: "resend",
    async send(message) {
      const headers: Record<string, string> = {};
      if (message.messageId) headers["Message-ID"] = message.messageId;
      if (message.inReplyTo) headers["In-Reply-To"] = message.inReplyTo;
      if (message.references?.length) headers.References = message.references.join(" ");
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${options.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: message.from,
          to: message.to,
          cc: message.cc,
          reply_to: message.replyTo,
          subject: message.subject,
          html: message.html,
          text: message.text,
          ...(Object.keys(headers).length ? { headers } : {}),
          ...(message.attachments?.length
            ? {
                attachments: message.attachments.map((a) => ({
                  filename: a.filename,
                  content: Buffer.from(a.content).toString("base64"),
                })),
              }
            : {}),
        }),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(`Resend responded ${response.status}: ${detail.slice(0, 300)}`);
      }
    },
  };
}
