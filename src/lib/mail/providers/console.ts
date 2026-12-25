import type { Mailer } from "../types";

/** Development mailer: prints the email to the server console instead of sending it. */
export function createConsoleMailer(log: (...args: unknown[]) => void = console.info): Mailer {
  return {
    provider: "console",
    async send(message) {
      log(
        [
          "",
          "──────── email (console provider, not sent) ────────",
          `To:       ${message.to.join(", ")}`,
          ...(message.cc?.length ? [`Cc:       ${message.cc.join(", ")}`] : []),
          `From:     ${message.from}`,
          `Reply-To: ${message.replyTo ?? "-"}`,
          `Subject:  ${message.subject}`,
          ...(message.attachments?.length
            ? [
                `Attached: ${message.attachments.map((a) => `${a.filename} (${a.content.byteLength} bytes)`).join(", ")}`,
              ]
            : []),
          "",
          message.text,
          "────────────────────────────────────────────────────",
        ].join("\n"),
      );
    },
  };
}
