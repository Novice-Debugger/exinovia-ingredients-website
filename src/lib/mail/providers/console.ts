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
          `From:     ${message.from}`,
          `Reply-To: ${message.replyTo ?? "-"}`,
          `Subject:  ${message.subject}`,
          "",
          message.text,
          "────────────────────────────────────────────────────",
        ].join("\n"),
      );
    },
  };
}
