import { describe, expect, it, vi } from "vitest";
import { enquiryForms } from "@/config/forms";
import type { MailMessage } from "@/lib/mail";
import { submitEnquiry } from "./service";

describe("submitEnquiry", () => {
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

  it("sends a valid contact message with reply-to and the configured subject", async () => {
    const { send, deps } = setup();
    const result = await submitEnquiry(
      enquiryForms.contact,
      { fields: { name: "Ravi", email: "ravi@example.com", message: "Do you supply bakuchiol?" } },
      deps,
    );
    expect(result).toEqual({ ok: true });
    expect(send.mock.calls[0]![0]).toMatchObject({
      replyTo: "ravi@example.com",
      subject: "Website enquiry: Ravi",
    });
  });

  it("validates the fields of the specific form", async () => {
    const { send, deps } = setup();
    const result = await submitEnquiry(
      enquiryForms.sourcing,
      { fields: { name: "Ravi", email: "ravi@example.com", phone: "+91 98765 43210" } },
      deps,
    );
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: {
        "fields.ingredients": "Enter the ingredient(s) you require",
        "fields.quantity": "Enter the required quantity",
        "fields.deliveryLocation": "Delivery location is required",
      },
    });
    expect(send).not.toHaveBeenCalled();
  });

  it("builds the sourcing subject from the first ingredient line", async () => {
    const { send, deps } = setup();
    await submitEnquiry(
      enquiryForms.sourcing,
      {
        fields: {
          name: "Ravi",
          email: "ravi@example.com",
          phone: "+91 98765 43210",
          ingredients: "Bakuchiol\nCeramide NP",
          quantity: "1 kg",
          deliveryLocation: "Pune 411001",
        },
      },
      deps,
    );
    expect(send.mock.calls[0]![0].subject).toBe("Sourcing requirement: Bakuchiol (Ravi)");
  });

  it("drops honeypot submissions without sending", async () => {
    const { send, deps } = setup();
    const result = await submitEnquiry(
      enquiryForms.contact,
      { fields: { name: "Bot", email: "bot@example.com", message: "hi" }, website: "spam" },
      deps,
    );
    expect(result).toEqual({ ok: true });
    expect(send).not.toHaveBeenCalled();
  });
});
