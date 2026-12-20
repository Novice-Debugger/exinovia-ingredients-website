import { describe, expect, it, vi } from "vitest";
import { createCatalog } from "@/lib/catalog/catalog";
import type { Mailer, MailMessage } from "@/lib/mail";
import { submitEnquiry, type EnquiryServiceDeps } from "./service";
import { createMemoryStore } from "./store/memory";

const catalog = createCatalog({
  categories: {
    segments: [
      {
        id: "butters",
        name: "Butters & Waxes",
        label: "Butters & Waxes",
        shortLabel: "Butters & Waxes",
        noun: "a butter",
        image: "/categories/test.svg",
        imageAlt: "Butters & Waxes",
        icon: "leaf",
        description: "d",
      },
    ],
    industries: [{ id: "food", name: "Food", icon: "leaf" }],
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

let counter = 0;
const newId = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;

function setup(overrides: Partial<EnquiryServiceDeps> = {}) {
  const sent: MailMessage[] = [];
  const mailer: Mailer = {
    provider: "test",
    send: vi.fn(async (m: MailMessage) => void sent.push(m)),
  };
  const store = createMemoryStore();
  const deps: EnquiryServiceDeps = {
    catalog,
    store,
    mailer,
    mail: { from: "site@example.com", recipients: ["team@example.com"] },
    company: {
      name: "Exinovia Ingredients",
      email: "contact@exinovia.com",
      phone: "+91 63594 29294",
    },
    siteUrl: "https://example.com",
    ipHash: "ip",
    now: () => new Date("2026-12-14T06:00:00Z"),
    ...overrides,
  };
  return { sent, mailer, store, deps };
}

const contact = { name: "Asha Patel", organisation: "Glow <b>Co</b>", email: "asha@example.com" };
const rfq = (overrides: Record<string, unknown> = {}) => ({
  submissionId: newId(),
  contact,
  fields: { deliveryLocation: "Vadodara 390007" },
  product: { slug: "shea-butter", grade: "Unrefined" },
  lines: [
    {
      productSlug: "shea-butter",
      grade: "Unrefined",
      quantity: 500,
      unit: "g",
      packaging: "5 × 100 g",
    },
  ],
  ...overrides,
});

describe("submitEnquiry", () => {
  it("registers first, then notifies the team and acknowledges the customer", async () => {
    const { sent, store, deps } = setup();
    const result = await submitEnquiry("rfq", rfq(), deps);
    expect(result).toEqual({ ok: true, reference: "EI-ENQ-2026-10001" });

    const record = await store.get("EI-ENQ-2026-10001");
    // The category recorded (and emailed) is the customer-facing one, not the internal group.
    expect(record!.product).toMatchObject({ slug: "shea-butter", categoryName: "Butters & Waxes" });
    expect(record).toMatchObject({
      kind: "rfq",
      family: "RF01",
      teamNotification: "sent",
      customerAcknowledgement: "sent",
    });
    expect(record!.lines[0]).toMatchObject({
      listed: true,
      name: "Shea Butter",
      grade: "Unrefined",
      quantity: 500,
      packaging: "5 × 100 g",
    });

    const [team, ack] = sent;
    expect(team!.to).toEqual(["team@example.com"]);
    expect(team!.replyTo).toBe("asha@example.com");
    expect(team!.subject).toBe(
      "Request a Quotation: EI-ENQ-2026-10001 · Asha Patel · Glow <b>Co</b>",
    );
    expect(team!.html).toContain("Glow &lt;b&gt;Co&lt;/b&gt;");
    expect(team!.html).not.toContain("<b>Co</b>");
    expect(team!.text).toContain("https://example.com/admin/enquiries/EI-ENQ-2026-10001");
    expect(ack!.to).toEqual(["asha@example.com"]);
    expect(ack!.subject).toBe("Your requirements have been received (EI-ENQ-2026-10001)");
    expect(ack!.text).toContain("does not confirm availability, pricing or supply");
  });

  it("keeps the enquiry and records the failure when email delivery fails", async () => {
    const { store, deps } = setup();
    deps.mailer!.send = vi.fn().mockRejectedValue(new Error("SMTP down"));
    const result = await submitEnquiry("rfq", rfq(), deps);
    expect(result.ok).toBe(true);
    const record = await store.get("EI-ENQ-2026-10001");
    expect(record).toMatchObject({ teamNotification: "failed", customerAcknowledgement: "failed" });
    expect(record!.events.some((e) => e.note?.includes("SMTP down"))).toBe(true);
  });

  it("still registers when email is not configured", async () => {
    const { store, deps } = setup({ mailer: null });
    expect((await submitEnquiry("rfq", rfq(), deps)).ok).toBe(true);
    expect(await store.get("EI-ENQ-2026-10001")).toMatchObject({ teamNotification: "failed" });
  });

  it("is idempotent: a retried submission returns the same reference without re-sending", async () => {
    const { mailer, deps } = setup();
    const body = rfq();
    const first = await submitEnquiry("rfq", body, deps);
    const second = await submitEnquiry("rfq", body, deps);
    expect(second).toEqual(first);
    expect(mailer.send).toHaveBeenCalledTimes(2); // team + acknowledgement, once
  });

  it("skips the acknowledgement when only a phone number is given", async () => {
    const { sent, store, deps } = setup();
    await submitEnquiry("rfq", rfq({ contact: { name: "Ravi", phone: "+91 98765 43210" } }), deps);
    expect(sent).toHaveLength(1);
    expect(await store.get("EI-ENQ-2026-10001")).toMatchObject({
      customerAcknowledgement: "skipped",
    });
  });

  it("links typed rows to the catalogue and keeps unlisted ingredients and pasted text", async () => {
    const { store, deps } = setup();
    await submitEnquiry(
      "requirements",
      {
        submissionId: newId(),
        contact: { ...contact, phone: "+91 98765 43210" },
        fields: {
          need: "Trial quantity",
          industry: "Cosmetics & personal care",
          timeline: "Within 1 month",
          deliveryLocation: "Ahmedabad",
          consent:
            "I agree to be contacted by Exinovia Ingredients about this enquiry. We never share your details.",
        },
        lines: [
          { productSlug: "shea-butter", specification: "deodorised" },
          { name: "Bakuchiol", quantity: 50, unit: "g" },
        ],
        pasted: "Ceramide NP – 100 g",
      },
      deps,
    );
    const record = await store.get("EI-ENQ-2026-10001");
    expect(record!.lines.map((l) => [l.name, l.listed])).toEqual([
      ["Shea Butter", true],
      ["Bakuchiol", false],
    ]);
    expect(record!.pasted).toBe("Ceramide NP – 100 g");
  });

  it("rejects unknown products, invalid grades and unknown kinds", async () => {
    const { deps } = setup();
    expect(
      await submitEnquiry(
        "rfq",
        rfq({ product: { slug: "unicorn-oil" }, lines: [{ productSlug: "unicorn-oil" }] }),
        deps,
      ),
    ).toMatchObject({
      ok: false,
      fieldErrors: { product: expect.stringMatching(/no longer listed/) },
    });
    expect(
      await submitEnquiry("rfq", rfq({ product: { slug: "shea-butter", grade: "Golden" } }), deps),
    ).toMatchObject({
      ok: false,
      fieldErrors: { "product.grade": "Choose a listed refinement" },
    });
    expect(await submitEnquiry("careers", rfq(), deps)).toEqual({
      ok: false,
      reason: "unknown_kind",
    });
  });

  it("rate-limits repeated submissions from one visitor", async () => {
    const { deps } = setup();
    for (let i = 0; i < 5; i++) expect((await submitEnquiry("rfq", rfq(), deps)).ok).toBe(true);
    expect(await submitEnquiry("rfq", rfq(), deps)).toEqual({ ok: false, reason: "rate_limited" });
  });

  it("silently accepts but never registers honeypot submissions", async () => {
    const { store, mailer, deps } = setup();
    expect(await submitEnquiry("rfq", rfq({ website: "spam.example" }), deps)).toEqual({
      ok: true,
    });
    expect(await store.list({})).toHaveLength(0);
    expect(mailer.send).not.toHaveBeenCalled();
  });
});
