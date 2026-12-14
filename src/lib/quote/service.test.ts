import { describe, expect, it, vi } from "vitest";
import { createCatalog } from "@/lib/catalog/catalog";
import type { Mailer, MailMessage } from "@/lib/mail";
import { submitQuoteRequest } from "./service";

const catalog = createCatalog({
  attributes: {},
  categories: {
    segments: [{ id: "g", name: "Segment", icon: "leaf", summary: "s", description: "d" }],
    categories: [
      {
        slug: "butters",
        name: "Butters",
        segment: "g",
        icon: "nut",
        summary: "s",
        description: "d",
      },
    ],
  },
  productFiles: [
    {
      file: "butters.json",
      data: {
        category: "butters",
        products: [
          {
            slug: "shea-butter",
            name: "Shea Butter",
            options: { label: "Refinement", values: ["Refined", "Unrefined"] },
          },
        ],
      },
    },
  ],
});

function setup() {
  const sent: MailMessage[] = [];
  const mailer: Mailer = {
    provider: "test",
    send: vi.fn(async (m: MailMessage) => void sent.push(m)),
  };
  const deps = {
    catalog,
    mailer,
    mail: { from: "site@example.com", recipients: ["team@example.com"] },
    companyName: "Exinovia Ingredients",
    siteUrl: "https://example.com",
    now: () => new Date("2026-12-06T06:00:00Z"),
    random: () => 0.5,
  };
  return { sent, mailer, deps };
}

const customer = {
  name: "Asha Patel",
  email: "asha@example.com",
  phone: "+91 98765 43210",
  deliveryLocation: "Vadodara 390007",
  organisation: "Glow Co <script>",
};

describe("submitQuoteRequest", () => {
  it("emails the team with resolved items and the customer as reply-to", async () => {
    const { sent, deps } = setup();
    const result = await submitQuoteRequest(
      {
        customer,
        items: [
          {
            productSlug: "shea-butter",
            option: "Unrefined",
            quantity: 500,
            unit: "g",
            packaging: "5 × 100 g",
          },
          { customName: "Bakuchiol", quantity: 50, unit: "g" },
        ],
      },
      deps,
    );

    expect(result).toEqual({ ok: true, reference: "EXQ-20261206-JJJJ" });
    expect(sent).toHaveLength(1);
    const email = sent[0]!;
    expect(email.to).toEqual(["team@example.com"]);
    expect(email.replyTo).toBe("asha@example.com");
    expect(email.subject).toBe(
      "Quotation request EXQ-20261206-JJJJ: Asha Patel · Glow Co <script> (2 ingredients)",
    );
    expect(email.text).toContain(
      "Shea Butter | Butters | Refinement: Unrefined | 500 g | Packaging: 5 × 100 g",
    );
    expect(email.text).toContain("Bakuchiol (not in catalogue)");
    expect(email.html).toContain("Glow Co &lt;script&gt;");
    expect(email.html).not.toContain("<script>");
  });

  it("returns field errors for invalid customer details and quantities", async () => {
    const { mailer, deps } = setup();
    const result = await submitQuoteRequest(
      {
        customer: { ...customer, email: "bad" },
        items: [{ productSlug: "shea-butter", quantity: 5, unit: "g" }],
      },
      deps,
    );
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: {
        "customer.email": "Enter a valid email address",
        "items.0.quantity": "Minimum is 10 g",
      },
    });
    expect(mailer.send).not.toHaveBeenCalled();
  });

  it("rejects products that no longer exist and invalid options", async () => {
    const { deps } = setup();
    const result = await submitQuoteRequest(
      {
        customer,
        items: [
          { productSlug: "unicorn-oil", quantity: 1, unit: "kg" },
          { productSlug: "shea-butter", option: "Golden", quantity: 1, unit: "kg" },
        ],
      },
      deps,
    );
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: {
        "items.0": expect.stringMatching(/no longer listed/),
        "items.1.option": "Choose a valid refinement",
      },
    });
  });

  it("requires at least one item", async () => {
    const { deps } = setup();
    const result = await submitQuoteRequest({ customer, items: [] }, deps);
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: { items: expect.stringMatching(/at least one/) },
    });
  });

  it("silently accepts but does not send honeypot submissions", async () => {
    const { mailer, deps } = setup();
    const result = await submitQuoteRequest(
      {
        customer,
        items: [{ productSlug: "shea-butter", quantity: 1, unit: "kg" }],
        website: "spam.example",
      },
      deps,
    );
    expect(result.ok).toBe(true);
    expect(mailer.send).not.toHaveBeenCalled();
  });

  it("propagates delivery failures so the API can report them", async () => {
    const { deps } = setup();
    deps.mailer.send = vi.fn().mockRejectedValue(new Error("SMTP down"));
    await expect(
      submitQuoteRequest(
        { customer, items: [{ productSlug: "shea-butter", quantity: 1, unit: "kg" }] },
        deps,
      ),
    ).rejects.toThrow("SMTP down");
  });
});
