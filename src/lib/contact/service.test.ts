import { describe, expect, it, vi } from "vitest";
import type { MailMessage } from "@/lib/mail";
import { submitContactMessage } from "./service";

describe("submitContactMessage", () => {
  const setup = () => {
    const send = vi.fn(async (message: MailMessage) => void message);
    return {
      send,
      deps: {
        mailer: { provider: "test", send },
        mail: { from: "a@b.co", recipients: ["team@b.co"] },
        companyName: "X",
      },
    };
  };

  it("sends valid messages with reply-to set", async () => {
    const { send, deps } = setup();
    const result = await submitContactMessage(
      { fields: { name: "Ravi", email: "ravi@example.com", message: "Do you stock bakuchiol?" } },
      deps,
    );
    expect(result).toEqual({ ok: true });
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]![0]).toMatchObject({
      replyTo: "ravi@example.com",
      subject: "Website enquiry: Ravi",
    });
  });

  it("validates required fields", async () => {
    const { send, deps } = setup();
    const result = await submitContactMessage(
      { fields: { name: "Ravi", email: "ravi@example.com" } },
      deps,
    );
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: { "fields.message": "Message is required" },
    });
    expect(send).not.toHaveBeenCalled();
  });
});
