import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createPGliteDb, sql, type Db } from "@/lib/admin/db";
import { createIngredientMatcher } from "@/lib/admin/ingredient-match";
import { addSupplierIngredient, createSupplier, type SupplierInput } from "@/lib/admin/suppliers";
import type { MailMessage, Mailer } from "@/lib/mail/types";
import {
  findCustomer,
  linkEnquiryCustomers,
  listCustomers,
  matchOrCreateCustomer,
} from "./customers";
import {
  emailCounts,
  getEmail,
  ingestMessage,
  listEmails,
  mailboxCounts,
  markParty,
  type IngestContext,
} from "./emails";
import {
  createEnquiry,
  getEnquiry,
  productInput,
  recordOutcome,
  type CatalogLookup,
} from "./enquiries";
import {
  cleanEnvValue,
  decryptToken,
  encryptToken,
  GMAIL_MODIFY_SCOPE,
  googleConfig,
  listAccounts,
  saveAccount,
} from "./google";
import {
  IMPORT_MAX_ATTEMPTS,
  importDue,
  importQuery,
  importStep,
  startImport,
  validImportDate,
} from "./mail-import";
import { emailHtml } from "./email-html";
import { changeEmailState } from "./mail-labels";
import type { ParsedMessage } from "./mail/parse";
import { syncAccount } from "./mail-sync";
import type { CrmMailer } from "./outbox";
import { sendCrmEmail } from "./outbox";
import { createReader } from "./reader";
import { prepareThankYou, registerFromEmail, sendDraft, thankYouDraft } from "./register";
import {
  acceptCurrentQuotation,
  getQuotation,
  listQuotations,
  markQuotationSent,
  saveDraft,
  startQuotation,
} from "./quotations";
import { getSettings, saveSettings, defaultSettings } from "./settings";
import { recordQuote, refreshMatches, selectQuote, getSourcing, sendRfqs } from "./sourcing";

const products = [
  {
    slug: "niacinamide",
    name: "Niacinamide",
    cas: "98-92-0",
    category: "cosmetic",
    aka: ["Vitamin B3"],
  },
  { slug: "allantoin", name: "Allantoin", cas: "97-59-6", category: "cosmetic" },
  { slug: "ceramide-np", name: "Ceramide NP", cas: "100403-19-8", category: "cosmetic" },
];
const matcher = createIngredientMatcher(products);
const catalog: CatalogLookup = {
  resolve: (name) => matcher.resolve(name),
  product: (slug) => products.find((p) => p.slug === slug),
};
const reader = createReader({ products });

const supplier = (name: string, email: string): SupplierInput => ({
  name,
  type: "manufacturer",
  status: "active",
  contactName: "",
  email,
  extraEmails: "",
  phone: "",
  website: "",
  gstin: "",
  address: "",
  city: "Mumbai",
  state: "Maharashtra",
  country: "India",
  certifications: [],
  paymentTerms: "",
  notes: "",
});

const message = (m: Partial<ParsedMessage>): ParsedMessage => ({
  fromName: "",
  fromEmail: "",
  to: ["contact@exinovia.com"],
  cc: [],
  subject: "",
  date: new Date(),
  messageId: `<${crypto.randomUUID()}@example.com>`,
  inReplyTo: "",
  references: [],
  text: "",
  attachments: [],
  headers: {},
  ...m,
});

function fakeMailer(): { mailer: CrmMailer; sent: MailMessage[] } {
  const sent: MailMessage[] = [];
  const m: Mailer = { provider: "fake", send: async (msg) => void sent.push(msg) };
  return {
    sent,
    mailer: {
      mailer: m,
      from: "Exinovia <contact@exinovia.com>",
      fromEmail: "contact@exinovia.com",
      viaGmail: false,
    },
  };
}

let db: Db;
let ctx: IngestContext;
beforeAll(async () => {
  vi.spyOn(console, "info").mockImplementation(() => {});
  db = await createPGliteDb();
  ctx = {
    origin: "gmail",
    mailbox: "contact@exinovia.com",
    actor: "test",
    settings: await getSettings(db),
    reader,
  };
}, 60_000);
afterAll(() => vi.restoreAllMocks());

describe("settings", () => {
  it("saves switches, texts and company details, and ignores invalid values", async () => {
    await saveSettings(
      db,
      {
        autoReminder: true,
        ackTemplate: "Hello {name}, ref {reference}",
        company: { ...defaultSettings.company, gstin: "24ABCDE1234F1Z5" },
        // @ts-expect-error wrong type is skipped
        readPrices: "yes",
      },
      "test",
    );
    const s = await getSettings(db);
    expect(s.autoReminder).toBe(true);
    expect(s.readPrices).toBe(true);
    expect(s.ackTemplate).toContain("{reference}");
    expect(s.company.gstin).toBe("24ABCDE1234F1Z5");
    await saveSettings(db, { autoReminder: false }, "test");
  });
});

describe("customers", () => {
  it("matches by email, fills in blanks, and keeps buyers and referral partners apart", async () => {
    const a = await matchOrCreateCustomer(
      db,
      "buyer",
      { name: "Riya", email: "Riya@Brand.in" },
      "t",
    );
    const b = await matchOrCreateCustomer(
      db,
      "buyer",
      { email: "riya@brand.in", organisation: "Serum Brand", phone: "+91 98765 43210" },
      "t",
    );
    expect(b).toBe(a);
    const found = await findCustomer(db, "buyer", { phone: "9876543210" });
    expect(found?.organisation).toBe("Serum Brand");
    const partner = await matchOrCreateCustomer(
      db,
      "referral_partner",
      { organisation: "Partner Co", email: "riya@brand.in" },
      "t",
    );
    expect(partner).not.toBe(a);
    const { counts } = await listCustomers(db);
    expect(counts.referral_partner).toBeGreaterThanOrEqual(1);
  });

  it("links an enquiry to its buyer and referrer", async () => {
    const { id } = await createEnquiry(
      db,
      {
        type: "reference",
        source: "phone",
        customer: { name: "Neha", organisation: "Haircare", email: "neha@hair.in", phone: "" },
        referrer: { business: "Partner Co", email: "partner@co.in" },
        thankReferrer: true,
        deliverTo: "Surat",
        neededBy: "",
        message: "",
        products: [productInput({ name: "Allantoin", quantity: 25 }, catalog)!],
      },
      "t",
    );
    const { customerId, referrerId } = await linkEnquiryCustomers(
      db,
      id,
      { name: "Neha", organisation: "Haircare", email: "neha@hair.in" },
      { business: "Partner Co", email: "partner@co.in" },
      "t",
    );
    expect(customerId).toBeTruthy();
    expect(referrerId).toBeTruthy();
    const [row] = await db.query(
      sql`SELECT customer_id, referrer_id FROM enquiries WHERE id = ${id}`,
    );
    expect(String(row!.customer_id)).toBe(customerId);
    expect(String(row!.referrer_id)).toBe(referrerId);
  });
});

describe("email arrival", () => {
  it("lists an enquiry-like email as a potential enquiry with products read", async () => {
    const r = await ingestMessage(
      db,
      message({
        fromName: "Skincare brand",
        fromEmail: "buy@skin.in",
        subject: "Requirement: Ceramide NP 2 kg + sample",
        text: "Hi, we need Ceramide NP, about 2 kg to start. Please share COA and price. Delivery to Bengaluru.",
      }),
      ctx,
    );
    expect(r.category).toBe("potential");
    const email = await getEmail(db, r.id);
    expect(email?.reading.enquiry?.products[0]?.name).toBe("Ceramide NP");
    expect(email?.reading.enquiry?.products[0]?.quantity).toBe(2);
    expect(email?.reading.contact?.email).toBe("buy@skin.in");
    expect((await emailCounts(db)).potential).toBeGreaterThanOrEqual(1);
  });

  it("sets automated mail aside and never stores the same message twice", async () => {
    const m = message({
      fromEmail: "no-reply@news.com",
      subject: "Our December newsletter",
      text: "Offers",
      headers: { "list-unsubscribe": "<x>" },
    });
    const first = await ingestMessage(db, m, ctx);
    const again = await ingestMessage(db, m, ctx);
    expect(first.category).toBe("ignored");
    expect(again.duplicate).toBe(true);
    expect(again.id).toBe(first.id);
  });

  it("links a forwarded enquiry with the original sender as the customer", async () => {
    const r = await ingestMessage(
      db,
      message({
        fromName: "Partner business",
        fromEmail: "team@partner.in",
        subject: "Fwd: Requirement - Allantoin 25 kg",
        text: [
          "Hi team, we got this requirement but don't deal in it. Please connect with them directly.",
          "",
          "---------- Forwarded message ---------",
          "From: Haircare brand <buyer@haircare.in>",
          "Date: 23 Dec 2026",
          "Subject: Requirement - Allantoin",
          "",
          "Dear sir, we need Allantoin, cosmetic grade, 25 kg. Please share price with COA, delivery to Surat.",
        ].join("\n"),
      }),
      ctx,
    );
    const email = await getEmail(db, r.id);
    expect(email?.category).toBe("potential");
    expect(email?.reading.forward?.forwarded).toBe(true);
    expect(email?.reading.contact?.email).toBe("buyer@haircare.in");
    expect(email?.reading.enquiry?.deliverTo).toContain("Surat");
  });
});

describe("registering from an email", () => {
  it("creates the enquiry, links the customer and email, finds suppliers and acknowledges", async () => {
    const s = await createSupplier(db, supplier("Ceramide Co", "sales@ceramide.co"), "t");
    await addSupplierIngredient(
      db,
      s,
      { key: "ceramide-np", slug: "ceramide-np", name: "Ceramide NP" },
      { grade: "", price: 9000, currency: "INR", priceUnit: "kg", notes: "" },
      "t",
    );
    const r = await ingestMessage(
      db,
      message({
        fromName: "Purchase team",
        fromEmail: "purchase@cream.in",
        subject: "Ceramide NP 5 kg",
        text: "Kindly quote Ceramide NP 5 kg with COA. Delivery to Pune.",
      }),
      ctx,
    );
    const result = await registerFromEmail(
      db,
      {
        emailId: r.id,
        type: "fresh",
        customer: {
          name: "Purchase team",
          organisation: "Cream Co",
          email: "purchase@cream.in",
          phone: "",
        },
        thankReferrer: false,
        deliverTo: "Pune",
        neededBy: "",
        message: "",
        products: [productInput({ name: "Ceramide NP", quantity: 5 }, catalog)!],
        sendAck: true,
        thankReferrerNow: false,
      },
      catalog,
      { name: "Tester", email: "contact@exinovia.com" },
    );
    expect(result?.reference).toMatch(/^EI-ENQ-\d{4}-1\d{4}$/);
    expect(result?.ack?.ok).toBe(true);
    const enquiry = await getEnquiry(db, result!.reference);
    expect(enquiry?.source).toBe("email");
    expect(enquiry?.buyerSteps).toContain("acknowledged");
    expect(enquiry?.customerId).toBeTruthy();
    const email = await getEmail(db, r.id);
    expect(email?.category).toBe("enquiry");
    expect(email?.enquiryReference).toBe(result!.reference);
    const sourcing = await getSourcing(db, result!.id);
    expect(sourcing.suppliers.map((x) => x.supplierId)).toContain(s);
    const sent = await listEmails(db, { query: result!.reference });
    expect(
      sent.rows.some((m) => m.direction === "out" && m.subject.includes(`[${result!.reference}]`)),
    ).toBe(true);
  });
});

describe("replies linked by reference", () => {
  it("marks the supplier replied, clears the follow-up and reads the price", async () => {
    const s = await createSupplier(db, supplier("Niacin Works", "quotes@niacin.in"), "t");
    await addSupplierIngredient(
      db,
      s,
      { key: "niacinamide", slug: "niacinamide", name: "Niacinamide" },
      { grade: "", currency: "INR", priceUnit: "kg", notes: "" },
      "t",
    );
    const { id, reference } = await createEnquiry(
      db,
      {
        type: "fresh",
        source: "email",
        customer: { name: "Buyer", organisation: "", email: "buyer@x.in", phone: "" },
        thankReferrer: false,
        deliverTo: "",
        neededBy: "",
        message: "",
        products: [productInput({ name: "Niacinamide", quantity: 25 }, catalog)!],
      },
      "t",
    );
    await refreshMatches(db, id, catalog);
    const sent: MailMessage[] = [];
    await sendRfqs(
      db,
      id,
      [s],
      {
        mailer: { provider: "fake", send: async (m) => void sent.push(m) },
        from: "Exinovia <contact@exinovia.com>",
        replyTo: "contact@exinovia.com",
        sender: { name: "T", email: "contact@exinovia.com" },
        company: {
          name: "Exinovia Ingredients",
          email: "contact@exinovia.com",
          phone: "",
          website: "",
        },
      },
      "t",
    );
    expect(sent[0]?.messageId).toMatch(/^<crm-/);
    const reply = await ingestMessage(
      db,
      message({
        fromName: "Niacin Works",
        fromEmail: "quotes@niacin.in",
        subject: `Re: ${sent[0]!.subject}`,
        inReplyTo: sent[0]!.messageId!,
        text: "Dear sir, our best price for Niacinamide is Rs. 1,250 per kg, lead time 5 days, MOQ 25 kg.",
      }),
      ctx,
    );
    expect(reply.category).toBe("supplier");
    expect(reply.enquiryId).toBe(id);
    const [row] = await db.query(
      sql`SELECT status, follow_up_on FROM enquiry_suppliers WHERE enquiry_id = ${id} AND supplier_id = ${s}`,
    );
    expect(row!.status).toBe("replied");
    expect(row!.follow_up_on).toBeNull();
    const email = await getEmail(db, reply.id);
    const read = email!.reading.prices!;
    const figure = read.perProduct[0] ?? read.overall;
    expect(figure.price).toBe(1250);
    expect(figure.leadDays).toBe(5);
    void reference;
  });
});

describe("quotations", () => {
  it("drafts from the chosen price, revises with products priced later, and is accepted on a win", async () => {
    const s1 = await createSupplier(db, supplier("Q One", "one@q.in"), "t");
    const s2 = await createSupplier(db, supplier("Q Two", "two@q.in"), "t");
    for (const s of [s1, s2]) {
      await addSupplierIngredient(
        db,
        s,
        { key: "niacinamide", slug: "niacinamide", name: "Niacinamide" },
        { grade: "", currency: "INR", priceUnit: "kg", notes: "" },
        "t",
      );
      await addSupplierIngredient(
        db,
        s,
        { key: "allantoin", slug: "allantoin", name: "Allantoin" },
        { grade: "", currency: "INR", priceUnit: "kg", notes: "" },
        "t",
      );
    }
    const { id, reference } = await createEnquiry(
      db,
      {
        type: "reference",
        source: "email",
        customer: { name: "Karan", organisation: "Brand", email: "karan@brand.in", phone: "" },
        referrer: { business: "Ref Co", email: "hello@ref.co" },
        thankReferrer: true,
        deliverTo: "Pune",
        neededBy: "",
        message: "",
        products: [
          productInput({ name: "Niacinamide", quantity: 25 }, catalog)!,
          productInput({ name: "Allantoin", quantity: 5 }, catalog)!,
        ],
      },
      "t",
    );
    await refreshMatches(db, id, catalog);
    const sourcing = await getSourcing(db, id);
    const [niacin, allantoin] = (await getEnquiry(db, reference))!.productRows;
    const quote = (sup: string, product: string) =>
      sourcing.quotes.find((q) => q.supplierId === sup && q.productId === product)!;
    await recordQuote(
      db,
      id,
      quote(s1, niacin!.id).id,
      { status: "quoted", price: 1000, currency: "INR", priceUnit: "kg", notes: "" },
      "t",
    );
    await recordQuote(
      db,
      id,
      quote(s2, niacin!.id).id,
      { status: "quoted", price: 900, currency: "INR", priceUnit: "kg", notes: "" },
      "t",
    );
    await selectQuote(db, id, quote(s1, niacin!.id).id, true, "t");

    const first = await startQuotation(db, id, "t");
    let q = (await getQuotation(db, first!.id))!;
    expect(q.code).toMatch(/^EI-QT-\d{4}$/);
    expect(q.lines).toHaveLength(2);
    const line = q.lines.find((l) => l.productId === niacin!.id)!;
    expect(line.cost).toBe(1000); // the chosen price, not the lowest
    expect(line.price).toBe(1150); // 15% default margin
    expect(line.gstPct).toBe(18);
    expect(q.lines.find((l) => l.productId === allantoin!.id)?.price).toBeUndefined();

    // Opening again returns the same draft.
    expect((await startQuotation(db, id, "t"))!.id).toBe(first!.id);

    const saved = await saveDraft(db, q.id, {
      customer: q.customer,
      validUntil: q.validUntil,
      terms: q.terms,
      notes: "",
      lines: [
        {
          id: line.id,
          kind: "product",
          description: line.description,
          details: line.details,
          quantity: 25,
          unit: "kg",
          price: 1200,
          marginPct: 20,
          gstPct: 18,
        },
        {
          kind: "charge",
          description: "Freight to Pune",
          details: "",
          quantity: 1,
          unit: "lot",
          price: 500,
          gstPct: 18,
        },
      ],
    });
    expect(saved).toBe("saved");
    q = (await getQuotation(db, q.id))!;
    expect(q.lines).toHaveLength(2);
    expect(q.totals.subtotal).toBe(30_500);
    expect(q.totals.total).toBe(35_990);

    await markQuotationSent(db, q.id, { to: ["karan@brand.in"], actor: "t" });
    expect(
      await saveDraft(db, q.id, { customer: q.customer, terms: "", notes: "", lines: [] }),
    ).toBe("locked");

    // Allantoin priced later → the revision of the same number adds it.
    await recordQuote(
      db,
      id,
      quote(s2, allantoin!.id).id,
      { status: "quoted", price: 400, currency: "INR", priceUnit: "kg", notes: "" },
      "t",
    );
    const revision = await startQuotation(db, id, "t");
    const r1 = (await getQuotation(db, revision!.id))!;
    expect(r1.code).toBe(`${q.code}-R1`);
    expect(r1.lines.map((l) => l.description)).toEqual([
      "Niacinamide",
      "Allantoin",
      "Freight to Pune",
    ]);
    await markQuotationSent(db, r1.id, { to: ["karan@brand.in"], actor: "t" });
    expect((await getQuotation(db, q.id))!.status).toBe("revised");

    await recordOutcome(
      db,
      id,
      [
        { productId: niacin!.id, won: true, reason: "" },
        { productId: allantoin!.id, won: false, reason: "Price" },
      ],
      30000,
      "t",
    );
    await acceptCurrentQuotation(db, id);
    expect((await getQuotation(db, r1.id))!.status).toBe("accepted");
    const { counts } = await listQuotations(db);
    expect(counts.accepted).toBeGreaterThanOrEqual(1);

    // The thank-you to the referrer is a draft until someone sends it.
    const draftId = await prepareThankYou(db, id, "Tester");
    expect(draftId).toBeTruthy();
    expect(await prepareThankYou(db, id, "Tester")).toBeUndefined();
    const draft = await thankYouDraft(db, id);
    expect(draft?.status).toBe("draft");
    expect(draft?.to).toEqual(["hello@ref.co"]);
    const result = await sendDraft(
      db,
      draft!.id,
      { to: draft!.to, subject: draft!.subject, text: draft!.body },
      "Tester",
    );
    expect(result.ok).toBe(true);
    expect((await thankYouDraft(db, id))?.status).toBe("sent");
  });
});

describe("sending from the CRM", () => {
  it("stores the email, threads replies and records failures", async () => {
    const { mailer, sent } = fakeMailer();
    const ok = await sendCrmEmail(
      db,
      {
        to: ["a@b.in"],
        subject: "Hello",
        text: "Line one\n\nLine two",
        category: "customer",
        actor: "t",
        replyTo: { messageId: "<p@x>", threadKey: "<p@x>", origin: "gmail" },
      },
      mailer,
    );
    expect(ok.ok).toBe(true);
    expect(sent[0]?.inReplyTo).toBe("<p@x>");
    expect(sent[0]?.html).toContain("<p");
    const failing: CrmMailer = {
      ...mailer,
      mailer: {
        provider: "x",
        send: async () => {
          throw new Error("SMTP down");
        },
      },
    };
    const bad = await sendCrmEmail(
      db,
      { to: ["a@b.in"], subject: "Hi", text: "x", category: "customer", actor: "t" },
      failing,
    );
    expect(bad.ok).toBe(false);
    expect((await getEmail(db, bad.emailId))?.status).toBe("failed");
  });
});

describe("Gmail", () => {
  it("encrypts tokens", () => {
    const key = Buffer.alloc(32, 7);
    const sealed = encryptToken("refresh-token", key);
    expect(sealed).not.toContain("refresh-token");
    expect(decryptToken(sealed, key)).toBe("refresh-token");
    expect(() => decryptToken(sealed, Buffer.alloc(32, 8))).toThrow();
  });

  it("syncs new inbox mail once each", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    vi.stubEnv("MAIL_TOKEN_KEY", "a-long-random-test-key-1234567890");
    const config = googleConfig()!;
    const accountId = await saveAccount(db, config, {
      userId: String((await db.query(sql`SELECT id FROM admin_users LIMIT 1`))[0]!.id),
      email: "contact@exinovia.com",
      refreshToken: "r",
      accessToken: "a",
      expiresIn: 3600,
    });
    const raw = [
      "From: Lotion Maker <buy@lotion.in>",
      "To: contact@exinovia.com",
      "Subject: Need Niacinamide 10 kg",
      "Message-ID: <sync-1@lotion.in>",
      "Date: Thu, 24 Dec 2026 10:00:00 +0530",
      "Content-Type: text/plain; charset=utf-8",
      "",
      "Please quote Niacinamide 10 kg, delivery to Indore.",
    ].join("\r\n");
    const fetchImpl = (async (url: string) => {
      if (url.includes("/messages?"))
        return Response.json({ messages: [{ id: "g1", threadId: "t1" }] });
      if (url.includes("/messages/g1"))
        return Response.json({
          id: "g1",
          threadId: "t1",
          raw: Buffer.from(raw).toString("base64url"),
        });
      return new Response("not found", { status: 404 });
    }) as typeof fetch;
    const account = {
      id: accountId,
      email: "contact@exinovia.com",
      shared: true,
      scan: true,
      lastError: "",
      connectedAt: new Date(),
      canModify: false,
      import: {
        state: "none",
        includeSent: true,
        total: 0,
        done: 0,
        stored: 0,
        skipped: 0,
        error: "",
      },
    } as const;
    const settings = await getSettings(db);
    const first = await syncAccount(db, account, undefined, { reader, settings, fetchImpl });
    expect(first).toMatchObject({ fetched: 1, stored: 1 });
    const second = await syncAccount(db, account, new Date(), { reader, settings, fetchImpl });
    expect(second.stored).toBe(0);
    const [row] = await db.query(
      sql`SELECT category, thread_key FROM emails WHERE external_id = 'g1'`,
    );
    expect(row).toMatchObject({ category: "potential", thread_key: "t1" });
    vi.unstubAllEnvs();
  });
});

describe("bringing in older mail", () => {
  it("checks dates and cleans pasted Google values", () => {
    const now = new Date("2026-12-26T06:00:00Z");
    expect(validImportDate("2026-04-01", now)).toBe(true);
    expect(validImportDate("2026-12-27", now)).toBe(false);
    expect(validImportDate("2026-02-30", now)).toBe(false);
    expect(validImportDate("2003-12-31", now)).toBe(false);
    expect(importQuery("2026-04-01", now, true)).toContain("{in:inbox in:sent}");
    expect(importQuery("2026-04-01", now, false)).toMatch(/^in:inbox after:1774981800 before:/);
    expect(cleanEnvValue(' "http://123-abc.apps.googleusercontent.com/" ')).toBe(
      "123-abc.apps.googleusercontent.com",
    );
  });

  it("lists every page, reads oldest first so replies link, resumes, and skips known mail", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    vi.stubEnv("MAIL_TOKEN_KEY", "a-long-random-test-key-1234567890");
    const config = googleConfig()!;
    const accountId = await saveAccount(db, config, {
      userId: String((await db.query(sql`SELECT id FROM admin_users LIMIT 1`))[0]!.id),
      email: "team@exinovia.com",
      refreshToken: "r",
      accessToken: "a",
      expiresIn: 3600,
    });
    const eml = (id: string, extra: string[], body: string) =>
      Buffer.from(
        [
          "From: Old Buyer <old@buyer.in>",
          "To: team@exinovia.com",
          `Message-ID: <${id}@buyer.in>`,
          "Date: Wed, 01 Apr 2026 10:00:00 +0530",
          "Content-Type: text/plain; charset=utf-8",
          ...extra,
          "",
          body,
        ].join("\r\n"),
      ).toString("base64url");
    // Gmail lists newest first: page 1 has the reply, page 2 the original.
    const messages: Record<string, string> = {
      reply: eml(
        "old-2",
        ["Subject: Re: Need Allantoin 50 kg", "In-Reply-To: <old-1@buyer.in>"],
        "Any update on the price?",
      ),
      original: eml(
        "old-1",
        ["Subject: Need Allantoin 50 kg"],
        "Please quote Allantoin 50 kg, delivery to Vadodara.",
      ),
    };
    const queries: string[] = [];
    const fetchImpl = (async (url: string) => {
      if (url.includes("/messages?")) {
        queries.push(decodeURIComponent(url));
        return url.includes("pageToken=p2")
          ? Response.json({ messages: [{ id: "original", threadId: "old-t" }] })
          : Response.json({ messages: [{ id: "reply", threadId: "old-t" }], nextPageToken: "p2" });
      }
      const id = url.split("/messages/")[1]!.split("?")[0]!;
      if (!messages[id]) return new Response("gone", { status: 404 });
      return Response.json({ id, threadId: "old-t", raw: messages[id] });
    }) as typeof fetch;
    const settings = await getSettings(db);

    await startImport(db, accountId, "2026-03-01", true);
    // A budget of 0 still does one unit of work per step, so this walks it step by step.
    const steps = [];
    for (let i = 0; i < 6; i++) {
      const r = await importStep(db, accountId, { reader, settings, fetchImpl, budgetMs: 0 });
      if (!r) break;
      steps.push(r.state);
      if (r.state === "done") break;
    }
    expect(steps[0]).toBe("listing");
    expect(steps.at(-1)).toBe("done");
    expect(queries[0]).toContain("{in:inbox+in:sent}");
    const rows = await db.query(sql`
      SELECT external_id, category FROM emails WHERE account_id = ${accountId} ORDER BY id`);
    expect(rows.map((r) => r.external_id)).toEqual(["original", "reply"]);
    const account = (await listAccounts(db)).find((a) => a.id === accountId)!;
    expect(account.import).toMatchObject({
      state: "done",
      total: 2,
      done: 2,
      stored: 2,
      from: "2026-03-01",
    });

    // Again from an earlier date: both are known, nothing is stored twice.
    await startImport(db, accountId, "2026-01-01", false);
    for (let i = 0; i < 6; i++) {
      const r = await importStep(db, accountId, { reader, settings, fetchImpl });
      if (!r || r.state === "done") break;
    }
    const again = (await listAccounts(db)).find((a) => a.id === accountId)!;
    expect(again.import).toMatchObject({ state: "done", stored: 0 });
    expect(
      (
        await db.query(sql`SELECT count(*)::int AS n FROM emails WHERE account_id = ${accountId}`)
      )[0]!.n,
    ).toBe(2);
    vi.unstubAllEnvs();
  });
});

describe("Mailbox import that cannot get stuck", () => {
  it("saves progress as it goes and skips a message that keeps failing", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    vi.stubEnv("MAIL_TOKEN_KEY", "a-long-random-test-key-1234567890");
    const config = googleConfig()!;
    const accountId = await saveAccount(db, config, {
      userId: String((await db.query(sql`SELECT id FROM admin_users LIMIT 1`))[0]!.id),
      email: "import@exinovia.com",
      refreshToken: "r",
      accessToken: "a",
      expiresIn: 3600,
    });
    const eml = (n: number) =>
      Buffer.from(
        [
          "From: Some Buyer <buyer" + n + "@example.in>",
          "To: import@exinovia.com",
          `Message-ID: <imp-${n}@example.in>`,
          "Date: Tue, 01 Dec 2026 10:00:00 +0530",
          `Subject: Need Urea ${n}`,
          "Content-Type: text/plain; charset=utf-8",
          "",
          "Please quote Urea 25 kg.",
        ].join("\r\n"),
      ).toString("base64url");
    const fetchImpl = (async (url: string) => {
      if (url.includes("/messages?"))
        return Response.json({
          messages: ["m3", "bad", "m1"].map((id) => ({ id, threadId: "t-" + id })),
        });
      const id = url.split("/messages/")[1]!.split("?")[0]!;
      // A message Gmail sends back broken every time: it must not hold up the rest.
      if (id === "bad") return Response.json({ id, threadId: "t-bad" });
      return Response.json({ id, threadId: "t-" + id, raw: eml(Number(id.slice(1))) });
    }) as typeof fetch;
    const settings = await getSettings(db);
    await startImport(db, accountId, "2026-12-01", true);

    const first = await importStep(db, accountId, { reader, settings, fetchImpl, budgetMs: 0 });
    expect(first).toMatchObject({ state: "importing", total: 3 });
    // Saved straight away, so the page shows the count even if a later step is stopped.
    expect((await listAccounts(db)).find((a) => a.id === accountId)!.import).toMatchObject({
      state: "importing",
      total: 3,
    });

    let last;
    for (let i = 0; i < 12; i++) {
      last = await importStep(db, accountId, { reader, settings, fetchImpl, budgetMs: 0 });
      if (!last || last.state === "done") break;
    }
    expect(last).toMatchObject({ state: "done", total: 3, done: 3, stored: 2, skipped: 1 });
    const rows = await db.query(
      sql`SELECT external_id FROM emails WHERE account_id = ${accountId} ORDER BY external_id`,
    );
    expect(rows.map((r) => r.external_id)).toEqual(["m1", "m3"]);

    // A step stopped part way leaves a try on the message; after three it is skipped unread.
    await startImport(db, accountId, "2026-12-01", true);
    await importStep(db, accountId, { reader, settings, fetchImpl, budgetMs: 0 });
    await db.query(sql`UPDATE mail_import_queue SET attempts = ${IMPORT_MAX_ATTEMPTS}
      WHERE account_id = ${accountId} AND external_id = 'bad'`);
    for (let i = 0; i < 6; i++) {
      last = await importStep(db, accountId, { reader, settings, fetchImpl, budgetMs: 0 });
      if (!last || last.state === "done") break;
    }
    expect(last).toMatchObject({ state: "done", skipped: 1, stored: 0 });

    // The background step leaves an import alone while Settings is moving it along.
    await startImport(db, accountId, "2026-12-01", true);
    await importStep(db, accountId, { reader, settings, fetchImpl, budgetMs: 0 });
    const background = await importDue(db, { reader, settings, fetchImpl, background: true });
    expect(background.find((r) => r.accountId === accountId)).toBeUndefined();
    vi.unstubAllEnvs();
  });
});

describe("Email formatting from Gmail", () => {
  it("is kept on arrival, and fetched once for emails brought in before", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    vi.stubEnv("MAIL_TOKEN_KEY", "a-long-random-test-key-1234567890");
    const config = googleConfig()!;
    const accountId = await saveAccount(db, config, {
      userId: String((await db.query(sql`SELECT id FROM admin_users LIMIT 1`))[0]!.id),
      email: "format@exinovia.com",
      refreshToken: "r",
      accessToken: "a",
      expiresIn: 3600,
    });
    const raw = Buffer.from(
      [
        "From: Sales <sales@format.example>",
        "To: format@exinovia.com",
        "Subject: Offer table",
        "Message-ID: <fmt-1@format.example>",
        "Content-Type: text/html; charset=utf-8",
        "",
        "<p>Offer</p><table><tr><td>Urea</td><td>1275 INR/Kg</td></tr></table>",
      ].join("\r\n"),
    ).toString("base64url");
    let fetches = 0;
    const fetchImpl = (async () => {
      fetches++;
      return Response.json({ id: "f1", threadId: "ft", raw });
    }) as typeof fetch;
    // An email brought in before formatting was kept: no row in email_bodies yet.
    const [row] = await db.query(sql`
      INSERT INTO emails (account_id, mailbox, origin, external_id, thread_key, message_id, direction,
        status, from_email, subject, body, sent_at, category, created_by)
      VALUES (${accountId}, 'format@exinovia.com', 'gmail', 'f1', 'ft', '<fmt-old@x>', 'in',
        'received', 'sales@format.example', 'Offer table', 'Offer Urea 1275 INR/Kg', now(),
        'unlinked', 'test')
      RETURNING id`);
    const email = (await getEmail(db, String(row!.id)))!;
    const first = await emailHtml(db, email, { fetchImpl });
    expect(first).toContain("<td>1275 INR/Kg</td>");
    expect(await emailHtml(db, email, { fetchImpl })).toBe(first);
    expect(fetches).toBe(1);
    // A pasted email has plain text only.
    const pasted = await ingestMessage(
      db,
      message({
        messageId: "<fmt-paste@x>",
        fromEmail: "p@paste.example",
        subject: "Pasted",
        text: "Hello",
      }),
      {
        ...ctx,
        origin: "paste",
      },
    );
    expect(await emailHtml(db, (await getEmail(db, pasted.id))!)).toBeUndefined();
    vi.unstubAllEnvs();
  });
});

describe("Marking a conversation as buyer or supplier", () => {
  it("marks the trail, remembers the person, and sorts the folders", async () => {
    const own = new Set(["contact@exinovia.com"]);
    const base = { ...ctx, origin: "paste" as const, own };
    const first = await ingestMessage(
      db,
      message({
        messageId: "<party-1@vendor.example>",
        fromEmail: "sales@vendor.example",
        fromName: "Vendor Sales",
        subject: "Our product list",
        text: "Hello, please find our offer.",
      }),
      { ...base, threadKey: "party-thread" },
    );
    const reply = await ingestMessage(
      db,
      message({
        messageId: "<party-2@exinovia.com>",
        fromEmail: "contact@exinovia.com",
        to: ["sales@vendor.example"],
        subject: "Re: Our product list",
        inReplyTo: "<party-1@vendor.example>",
        text: "Thank you, noted.",
      }),
      { ...base, threadKey: "party-thread" },
    );
    const email = (await getEmail(db, first.id))!;
    const result = await markParty(db, email, "supplier", { future: true, own, actor: "test" });
    expect(result).toMatchObject({ emails: 2, address: "sales@vendor.example" });
    expect((await getEmail(db, reply.id))!.party).toBe("supplier");

    // A later email from the same person, in a new conversation, is marked as it arrives.
    const later = await ingestMessage(
      db,
      message({
        messageId: "<party-3@vendor.example>",
        fromEmail: "sales@vendor.example",
        subject: "New price list",
        text: "Updated prices attached.",
      }),
      { ...base, threadKey: "party-thread-2" },
    );
    expect((await getEmail(db, later.id))!.party).toBe("supplier");

    // Folders and the Suppliers filter follow the mark.
    const sent = await listEmails(db, { box: "sent", tab: "suppliers" });
    expect(sent.rows.map((r) => r.id)).toContain(reply.id);
    expect(sent.rows.every((r) => r.direction === "out")).toBe(true);
    const inbox = await listEmails(db, { box: "inbox", tab: "suppliers" });
    expect(inbox.rows.map((r) => r.id)).toEqual(expect.arrayContaining([first.id, later.id]));
    expect(inbox.rows.every((r) => r.direction === "in")).toBe(true);
    const customers = await listEmails(db, { tab: "customers", limit: 500 });
    expect(customers.rows.map((r) => r.id)).not.toContain(first.id);
    const counts = await mailboxCounts(db, "inbox");
    expect(counts.suppliers).toBeGreaterThanOrEqual(2);

    // Clearing removes it from the conversation and forgets the person.
    await markParty(db, email, undefined, { future: true, own, actor: "test" });
    expect((await getEmail(db, first.id))!.party).toBeUndefined();
    const again = await ingestMessage(
      db,
      message({
        messageId: "<party-4@vendor.example>",
        fromEmail: "sales@vendor.example",
        subject: "Hello again",
        text: "Checking in.",
      }),
      { ...base, threadKey: "party-thread-3" },
    );
    expect((await getEmail(db, again.id))!.party).toBeUndefined();
  });
});

describe("Flag and Mark unread", () => {
  it("changes the CRM, and Gmail too once the mailbox allows it", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    vi.stubEnv("MAIL_TOKEN_KEY", "a-long-random-test-key-1234567890");
    const config = googleConfig()!;
    const [row] = await db.query(sql`SELECT id FROM emails WHERE external_id = 'g1'`);
    const email = (await getEmail(db, String(row!.id)))!;
    expect(email.origin).toBe("gmail");
    const calls: { url: string; body: string }[] = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      calls.push({ url, body: String(init?.body ?? "") });
      return Response.json({ id: "g1" });
    }) as typeof fetch;

    // Connected before the new permission: the CRM changes, Gmail is left alone.
    expect(await changeEmailState(db, email, { flagged: true }, fetchImpl)).toEqual({
      gmail: "not-allowed",
    });
    expect((await getEmail(db, email.id))?.flagged).toBe(true);
    expect(calls).toHaveLength(0);

    // Reconnected with gmail.modify: the same change reaches Gmail as labels.
    await saveAccount(db, config, {
      userId: String((await db.query(sql`SELECT id FROM admin_users LIMIT 1`))[0]!.id),
      email: "contact@exinovia.com",
      refreshToken: "r",
      accessToken: "a",
      expiresIn: 3600,
      scope: `openid ${GMAIL_MODIFY_SCOPE}`,
    });
    const result = await changeEmailState(db, email, { unread: true, flagged: false }, fetchImpl);
    expect(result).toEqual({ gmail: "updated" });
    expect(calls[0]!.url).toContain("/messages/g1/modify");
    expect(JSON.parse(calls[0]!.body)).toEqual({
      addLabelIds: ["UNREAD"],
      removeLabelIds: ["STARRED"],
    });
    expect(await getEmail(db, email.id)).toMatchObject({ unread: true, flagged: false });
  });
});
