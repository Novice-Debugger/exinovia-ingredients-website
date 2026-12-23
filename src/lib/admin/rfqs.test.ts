import { beforeAll, describe, expect, it } from "vitest";
import type { MailMessage, Mailer } from "@/lib/mail/types";
import { createPGliteDb, type Db } from "./db";
import { createIngredientMatcher } from "./ingredient-match";
import {
  createRfq,
  describeQuote,
  getRfq,
  listRfqs,
  parseRfqForm,
  recordReply,
  renderRfqEmail,
  rfqSuppliers,
  sendRfq,
  setRfqClosed,
} from "./rfqs";
import { createSupplier, type SupplierInput } from "./suppliers";

const matcher = createIngredientMatcher([
  { slug: "ashwagandha-extract", name: "Ashwagandha Extract", aka: ["Withania somnifera extract"] },
]);

const base: SupplierInput = {
  name: "Acme Botanicals",
  type: "manufacturer",
  status: "active",
  contactName: "Ravi Kumar",
  email: "sales@acme.example",
  extraEmails: "export@acme.example",
  phone: "",
  website: "",
  gstin: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  certifications: [],
  paymentTerms: "",
  notes: "",
};

const company = {
  name: "Exinovia Ingredients",
  email: "contact@exinovia.com",
  phone: "+91 99984 29495",
  website: "www.exinovia.com",
};
const sender = { name: "Aadey Shah", email: "contact@exinovia.com" };

let db: Db;
beforeAll(async () => {
  db = await createPGliteDb();
}, 60_000);

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) data.append(k, v);
  return data;
};

function fakeMailer(failFor: string[] = []) {
  const sent: MailMessage[] = [];
  const mailer: Mailer = {
    provider: "fake",
    async send(message) {
      if (message.to.some((t) => failFor.includes(t))) throw new Error("Mailbox unavailable");
      sent.push(message);
    },
  };
  return { mailer, sent };
}

describe("RFQ form and email", () => {
  it("needs an ingredient and links catalogue names", () => {
    expect(parseRfqForm(form({ ingredient: " " }), matcher.resolve).error).toMatch(/ingredient/);
    const { input } = parseRfqForm(
      form({
        ingredient: "withania somnifera extract",
        grade: "5% withanolides",
        quantity: "500 kg",
        message: "Line one\r\n\r\n\r\n\r\nLine two",
      }),
      matcher.resolve,
    );
    expect(input).toMatchObject({
      ingredient: { slug: "ashwagandha-extract", name: "Ashwagandha Extract" },
      quantity: "500 kg",
      message: "Line one\n\nLine two",
    });
  });

  it("writes to one supplier, escapes their text and carries the reference", () => {
    const email = renderRfqEmail(
      {
        ref: "EI-RFQ-2026-10001",
        subject: "Request for quotation: Ashwagandha Extract [EI-RFQ-2026-10001]",
        ingredient: { key: "ashwagandha-extract", name: "Ashwagandha Extract" },
        grade: "5%",
        quantity: "500 kg",
        deliveryTo: "",
        neededBy: "",
        message: "<b>Urgent</b>",
      },
      { supplierName: "Acme", contactName: "" },
      sender,
      company,
    );
    expect(email.text).toMatch(/^Dear Acme team,/);
    expect(email.text).toContain("Quantity: 500 kg");
    expect(email.text).not.toContain("Delivery to");
    expect(email.text).toContain("keep the reference EI-RFQ-2026-10001");
    expect(email.html).toContain("&lt;b&gt;Urgent&lt;/b&gt;");
    expect(email.html).not.toContain("<b>Urgent</b>");
  });
});

describe("RFQs", () => {
  it("sends one email per supplier, records failures, resends and tracks quotes", async () => {
    const acme = await createSupplier(db, base, "Tester");
    const zen = await createSupplier(
      db,
      {
        ...base,
        name: "Zen Naturals",
        contactName: "",
        email: "hello@zen.example",
        extraEmails: "",
      },
      "Tester",
    );
    const bad = await createSupplier(
      db,
      {
        ...base,
        name: "Bounce Ltd",
        contactName: "",
        email: "nobody@bounce.example",
        extraEmails: "",
      },
      "Tester",
    );
    const suppliers = await rfqSuppliers(db, [zen, acme, bad, "999", "x"]);
    expect(suppliers.map((s) => s.name)).toEqual(["Zen Naturals", "Acme Botanicals", "Bounce Ltd"]);
    expect(suppliers[1]!.emails).toEqual(["sales@acme.example", "export@acme.example"]);

    const { input } = parseRfqForm(
      form({ ingredient: "Ashwagandha Extract", quantity: "500 kg" }),
      matcher.resolve,
    );
    const { id, ref } = await createRfq(db, input!, suppliers, "Tester", "2026");
    expect(ref).toMatch(/^EI-RFQ-2026-1\d{4}$/);

    const fake = fakeMailer(["nobody@bounce.example"]);
    const options = {
      mailer: fake.mailer,
      from: "Exinovia <x@y.example>",
      replyTo: "contact@exinovia.com",
      sender,
      company,
    };
    expect(await sendRfq(db, id, options)).toEqual({ sent: 2, failed: 1 });
    // No supplier sees another supplier's address.
    expect(fake.sent.map((m) => m.to)).toEqual(
      expect.arrayContaining([
        ["hello@zen.example"],
        ["sales@acme.example", "export@acme.example"],
      ]),
    );
    expect(fake.sent).toHaveLength(2);
    expect(fake.sent[0]!.subject).toBe(`Request for quotation: Ashwagandha Extract [${ref}]`);
    expect(fake.sent[0]!.replyTo).toBe("contact@exinovia.com");

    // A second send only retries the failure, so nobody gets the email twice.
    const again = fakeMailer();
    expect(await sendRfq(db, id, { ...options, mailer: again.mailer })).toEqual({
      sent: 1,
      failed: 0,
    });
    expect(again.sent.map((m) => m.to)).toEqual([["nobody@bounce.example"]]);
    expect(await sendRfq(db, id, { ...options, mailer: again.mailer })).toEqual({
      sent: 0,
      failed: 0,
    });

    // Record a quote and a decline; quotes sort first, cheapest first.
    let rfq = (await getRfq(db, id))!;
    const byName = (name: string) => rfq.recipients.find((r) => r.supplierName === name)!;
    const terms = { grade: "5%", currency: "INR", priceUnit: "kg", notes: "" };
    expect(
      await recordReply(
        db,
        id,
        byName("Acme Botanicals").id,
        "quoted",
        { ...terms, price: 1800, moqKg: 25 },
        "Tester",
      ),
    ).toBe(true);
    expect(
      await recordReply(
        db,
        id,
        byName("Zen Naturals").id,
        "quoted",
        { ...terms, price: 1500, leadTimeDays: 7 },
        "Tester",
      ),
    ).toBe(true);
    expect(await recordReply(db, id, byName("Bounce Ltd").id, "declined", terms, "Tester")).toBe(
      true,
    );
    expect(await recordReply(db, "999", byName("Bounce Ltd").id, "declined", terms, "Tester")).toBe(
      false,
    );
    rfq = (await getRfq(db, id))!;
    expect(rfq.recipients.map((r) => r.supplierName)).toEqual([
      "Zen Naturals",
      "Acme Botanicals",
      "Bounce Ltd",
    ]);
    expect(describeQuote(rfq.recipients[0]!.quote)).toBe("5% · ₹1,500 per kg · 7 days");
    expect(rfq.recipients[0]!.repliedAt).toBeInstanceOf(Date);

    const [summary] = await listRfqs(db);
    expect(summary!.counts).toMatchObject({ total: 3, quoted: 2, declined: 1 });
    expect((await listRfqs(db, { supplierId: zen })).map((r) => r.ref)).toEqual([ref]);

    await setRfqClosed(db, id, true);
    expect((await getRfq(db, id))!.status).toBe("closed");
  });
});
