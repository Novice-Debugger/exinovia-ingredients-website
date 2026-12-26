import { beforeAll, describe, expect, it } from "vitest";
import { createPGliteDb, sql, type Db } from "@/lib/admin/db";
import { createIngredientMatcher } from "@/lib/admin/ingredient-match";
import { addSupplierIngredient, createSupplier, type SupplierInput } from "@/lib/admin/suppliers";
import { createSqlStore } from "@/lib/enquiry/store/sql";
import type { MailMessage, Mailer } from "@/lib/mail/types";
import { getDashboard, nextStep, periodStart } from "./dashboard";
import { addDays, followUpLabel, todayIso } from "./dates";
import {
  addEntry,
  createEnquiry,
  deleteEnquiry,
  listCounts,
  restoreEnquiry,
  suggestColumn,
  ensureProducts,
  getEnquiry,
  listEnquiries,
  listEvents,
  productInput,
  recordOutcome,
  setBuyerStep,
  setStage,
  stageCounts,
  type CatalogLookup,
} from "./enquiries";
import { listIngredients } from "./ingredients";
import { enquiryListParams } from "./query";
import { durationText, getReport, periodDates, reportPeriod, reportTables } from "./reports";
import { enquiryRfqSubject, renderEnquiryRfq } from "./rfq-email";
import { getSettings, saveSettings } from "./settings";
import {
  addSupplier,
  bestQuotes,
  chaseSupplier,
  fewestSuppliers,
  getSourcing,
  recentPrices,
  recordQuote,
  refreshMatches,
  removeSupplier,
  selectQuote,
  sendRfqs,
  type SourcingQuote,
} from "./sourcing";

const products = [
  {
    slug: "niacinamide",
    name: "Niacinamide",
    cas: "98-92-0",
    category: "cosmetic",
    aka: ["Vitamin B3"],
  },
  { slug: "hyaluronic-acid", name: "Hyaluronic acid", cas: "9067-32-7", category: "cosmetic" },
  { slug: "ceramide-np", name: "Ceramide NP", cas: "100403-19-8", category: "cosmetic" },
  { slug: "ashwagandha-extract", name: "Ashwagandha extract", category: "herbal" },
];
const matcher = createIngredientMatcher(products);
const catalog: CatalogLookup = {
  resolve: (name) => matcher.resolve(name),
  product: (slug) => products.find((p) => p.slug === slug),
};

const supplier = (
  name: string,
  email: string,
  extra: Partial<SupplierInput> = {},
): SupplierInput => ({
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
  ...extra,
});
const terms = (price?: number) => ({
  grade: "",
  price,
  currency: "INR",
  priceUnit: "kg",
  notes: "",
});
const company = {
  name: "Exinovia Ingredients",
  email: "contact@exinovia.com",
  phone: "+91 99984 29495",
  website: "www.exinovia.com",
};
const sender = { name: "Exinovia Founder", email: "contact@exinovia.com" };

function fakeMailer() {
  const sent: MailMessage[] = [];
  const mailer: Mailer = { provider: "fake", send: async (m) => void sent.push(m) };
  return {
    mailer,
    sent,
    options: {
      mailer,
      from: "Exinovia <noreply@exinovia.com>",
      replyTo: "contact@exinovia.com",
      sender,
      company,
    },
  };
}

let db: Db;
const ids = {} as Record<"s27" | "s14" | "s19" | "s42" | "paused", string>;
beforeAll(async () => {
  db = await createPGliteDb();
  ids.s27 = await createSupplier(
    db,
    supplier("Supplier 027", "s27@example.com", { contactName: "Neha" }),
    "test",
  );
  ids.s14 = await createSupplier(db, supplier("Supplier 014", "s14@example.com"), "test");
  ids.s19 = await createSupplier(db, supplier("Supplier 019", "s19@example.com"), "test");
  ids.s42 = await createSupplier(db, supplier("Supplier 042", "s42@example.com"), "test");
  ids.paused = await createSupplier(
    db,
    supplier("Paused Co", "p@example.com", { status: "paused" }),
    "test",
  );
  await addSupplierIngredient(
    db,
    ids.s27,
    { key: "niacinamide", slug: "niacinamide", name: "Niacinamide" },
    terms(900),
    "t",
  );
  await addSupplierIngredient(
    db,
    ids.s27,
    { key: "hyaluronic-acid", slug: "hyaluronic-acid", name: "Hyaluronic acid" },
    terms(),
    "t",
  );
  await addSupplierIngredient(
    db,
    ids.s14,
    { key: "niacinamide", slug: "niacinamide", name: "Niacinamide" },
    terms(),
    "t",
  );
  await addSupplierIngredient(
    db,
    ids.s19,
    { key: "x:hyaluronic acid low molecular weight", name: "Hyaluronic acid low molecular weight" },
    terms(),
    "t",
  );
  await addSupplierIngredient(
    db,
    ids.s42,
    { key: "ceramide-np", slug: "ceramide-np", name: "Ceramide NP" },
    terms(),
    "t",
  );
  await addSupplierIngredient(
    db,
    ids.paused,
    { key: "niacinamide", slug: "niacinamide", name: "Niacinamide" },
    terms(),
    "t",
  );
}, 60_000);

async function newEnquiry(
  names: [string, number][],
  extra: Partial<Parameters<typeof createEnquiry>[1]> = {},
) {
  return createEnquiry(
    db,
    {
      type: "fresh",
      source: "email",
      customer: {
        name: "Priya Nair",
        organisation: "Serum brand",
        email: "priya@example.com",
        phone: "",
      },
      thankReferrer: false,
      deliverTo: "Pune, Maharashtra",
      neededBy: "10 Jan",
      message: "",
      products: names.map(([name, quantity]) =>
        productInput({ name, quantity, unit: "kg" }, catalog)!,
      ),
      ...extra,
    },
    "Exinovia Founder",
  );
}

describe("dates", () => {
  it("adds calendar days and labels follow-ups against today", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    const now = new Date("2026-12-24T10:00:00+05:30");
    expect(todayIso(now)).toBe("2026-12-24");
    expect(followUpLabel("2026-12-23", now)).toEqual({ text: "Overdue · 23 Dec", tone: "danger" });
    expect(followUpLabel("2026-12-24", now).text).toBe("Today");
    expect(followUpLabel("2026-12-27", now).text).toBe("27 Dec");
  });

  it("starts weeks on Monday and quarters on their first month", () => {
    const now = new Date("2026-12-24T10:00:00+05:30");
    expect(periodStart("week", now)).toBe("2026-12-21");
    expect(periodStart("month", now)).toBe("2026-12-01");
    expect(periodStart("quarter", now)).toBe("2026-10-01");
  });
});

describe("enquiry register shared with the CRM", () => {
  it("keeps website enquiries in the same database, registered, with the live code format", async () => {
    const store = createSqlStore(async () => db);
    const submission = {
      submissionId: "web-1",
      kind: "rfq",
      family: "rfq",
      contact: { name: "Asha Rao", email: "asha@example.com" },
      fields: { deliveryLocation: "Vadodara, Gujarat" },
      product: { slug: "niacinamide", name: "Niacinamide", url: "/x" },
      lines: [
        { listed: true, productSlug: "niacinamide", name: "Niacinamide", quantity: 10, unit: "kg" },
      ],
    };
    const { reference, created } = await store.register(
      submission,
      new Date("2026-12-14T15:11:00Z"),
    );
    expect(created).toBe(true);
    expect(reference).toMatch(/^EI-ENQ-2026-1\d{4}$/);
    expect((await store.register(submission, new Date())).reference).toBe(reference);
    await store.recordDelivery(reference, "customer", "sent");

    const [row] = await db.query(sql`SELECT id FROM enquiries WHERE reference = ${reference}`);
    await ensureProducts(db, [String(row!.id)], catalog);
    await ensureProducts(db, [String(row!.id)], catalog);
    const enquiry = await getEnquiry(db, reference);
    expect(enquiry).toMatchObject({
      stage: "registered",
      source: "website",
      deliverTo: "Vadodara, Gujarat",
    });
    expect(enquiry!.buyerSteps).toEqual(["acknowledged"]);
    expect(enquiry!.productRows).toHaveLength(1);
    expect(enquiry!.productRows[0]).toMatchObject({
      name: "Niacinamide",
      cas: "98-92-0",
      quantity: 10,
    });
  });
});

describe("sourcing an enquiry", () => {
  it("matches suppliers per product, skipping paused suppliers", async () => {
    const { id } = await newEnquiry([
      ["Niacinamide", 25],
      ["Hyaluronic acid", 2],
      ["Ceramide NP", 1],
    ]);
    await refreshMatches(db, id, catalog);
    const { suppliers, quotes } = await getSourcing(db, id);
    expect(suppliers.map((s) => s.name).sort()).toEqual([
      "Supplier 014",
      "Supplier 019",
      "Supplier 027",
      "Supplier 042",
    ]);
    const product = async (name: string) =>
      (await getEnquiry(
        db,
        (await listEnquiries(db, { query: name })).rows[0]!.reference,
      ))!.productRows.find((p) => p.name === name)!.id;
    const ha = await product("Hyaluronic acid");
    const byHa = quotes.filter((q) => q.productId === ha);
    expect(byHa.find((q) => q.supplierId === ids.s27)?.match).toBe("cas");
    expect(byHa.find((q) => q.supplierId === ids.s19)?.match).toBe("name");
    // Same-category suggestions are offered too (Supplier 042 lists Ceramide NP, also cosmetic).
    expect(byHa.find((q) => q.supplierId === ids.s42)?.match).toBe("category");
    // The supplier's listed price is shown with the match.
    expect(quotes.find((q) => q.supplierId === ids.s27 && q.listed?.price === 900)).toBeTruthy();
  });

  it("sends each supplier one email for only its products, then moves to Sourcing with follow-ups", async () => {
    const { id, reference } = await newEnquiry([
      ["Niacinamide", 25],
      ["Hyaluronic acid", 1],
    ]);
    await refreshMatches(db, id, catalog);
    const { mailer, sent, options } = fakeMailer();
    const now = new Date("2026-12-22T13:00:00Z");
    const result = await sendRfqs(db, id, [ids.s27, ids.s14], options, "Exinovia Founder", now);
    expect(result).toEqual({ sent: 2, failed: 0, skipped: 0 });
    expect(mailer.provider).toBe("fake");
    const to27 = sent.find((m) => m.to.includes("s27@example.com"))!;
    const to14 = sent.find((m) => m.to.includes("s14@example.com"))!;
    expect(to27.subject).toBe(`RFQ ${reference} · Niacinamide 25 kg, Hyaluronic acid 1 kg`);
    expect(to14.subject).toBe(`RFQ ${reference} · Niacinamide 25 kg`);
    expect(to27.text).toContain("Dear Neha,");
    // The buyer is never named to suppliers.
    expect(to27.text).not.toContain("Priya");
    expect(to27.html).not.toContain("priya@example.com");

    const enquiry = (await getEnquiry(db, reference))!;
    expect(enquiry.stage).toBe("sourcing");
    const { suppliers } = await getSourcing(db, id);
    expect(suppliers.find((s) => s.supplierId === ids.s27)).toMatchObject({
      status: "asked",
      followUpOn: "2026-12-24",
    });
    // Sending again does not email anyone twice.
    expect(await sendRfqs(db, id, [ids.s27], options, "x", now)).toEqual({
      sent: 0,
      failed: 0,
      skipped: 1,
    });
    expect(sent).toHaveLength(2);
    // An asked supplier cannot be removed.
    expect(await removeSupplier(db, id, ids.s27, "x")).toBe(false);
  });

  it("records quotes, clears follow-ups on reply, picks the best price and the fewest suppliers", async () => {
    const { id, reference } = await newEnquiry([
      ["Niacinamide", 25],
      ["Hyaluronic acid", 1],
    ]);
    await refreshMatches(db, id, catalog);
    const { options } = fakeMailer();
    await sendRfqs(db, id, [ids.s27, ids.s14, ids.s19], options, "x");
    let { quotes } = await getSourcing(db, id);
    const enquiry = (await getEnquiry(db, reference))!;
    const [nia, ha] = enquiry.productRows;
    const quote = (supplierId: string, productId: string) =>
      quotes.find((q) => q.supplierId === supplierId && q.productId === productId)!.id;
    const priced = (price: number, leadDays = 3) => ({
      status: "quoted" as const,
      price,
      currency: "INR",
      priceUnit: "kg",
      leadDays,
      notes: "",
    });

    expect((await getEnquiry(db, reference))!.stage).toBe("sourcing");
    await recordQuote(db, id, quote(ids.s27, nia!.id), priced(900), "x");
    // The first supplier price moves the enquiry to Quotes Received by itself.
    expect((await getEnquiry(db, reference))!.stage).toBe("quotes_in");
    let s27 = (await getSourcing(db, id)).suppliers.find((s) => s.supplierId === ids.s27)!;
    // Hyaluronic acid is still waiting on Supplier 027, so its follow-up stays.
    expect(s27.followUpOn).toBeDefined();
    await recordQuote(db, id, quote(ids.s27, ha!.id), priced(5000), "x");
    s27 = (await getSourcing(db, id)).suppliers.find((s) => s.supplierId === ids.s27)!;
    expect(s27).toMatchObject({ status: "replied", followUpOn: undefined });

    await recordQuote(db, id, quote(ids.s14, nia!.id), priced(850, 5), "x");
    await recordQuote(
      db,
      id,
      quote(ids.s19, ha!.id),
      { status: "not_available", currency: "INR", priceUnit: "kg", notes: "" },
      "x",
    );
    ({ quotes } = await getSourcing(db, id));
    const best = bestQuotes(quotes);
    expect(best.get(nia!.id)).toBe(quote(ids.s14, nia!.id));
    expect(best.get(ha!.id)).toBe(quote(ids.s27, ha!.id));
    expect(fewestSuppliers(quotes)).toEqual([
      { supplierId: ids.s27, productIds: [nia!.id, ha!.id] },
    ]);

    expect(await selectQuote(db, id, quote(ids.s14, nia!.id), true, "x")).toBe(true);
    expect(await selectQuote(db, id, quote(ids.s27, nia!.id), true, "x")).toBe(true);
    ({ quotes } = await getSourcing(db, id));
    expect(
      quotes.filter((q) => q.productId === nia!.id && q.selected).map((q) => q.supplierId),
    ).toEqual([ids.s27]);
    // A product that was not quoted cannot be chosen.
    expect(await selectQuote(db, id, quote(ids.s19, ha!.id), true, "x")).toBe(false);

    const recent = await recentPrices(db, (await newEnquiry([["Niacinamide", 5]])).id, 60);
    expect(recent[0]).toMatchObject({ price: 850 });
  });

  it("marks a supplier No reply after the set number of follow-ups", async () => {
    const { id } = await newEnquiry([["Ceramide NP", 1]]);
    await refreshMatches(db, id, catalog);
    await sendRfqs(db, id, [ids.s42], fakeMailer().options, "x");
    expect(await chaseSupplier(db, id, ids.s42, "x")).toBe("chased");
    expect(await chaseSupplier(db, id, ids.s42, "x")).toBe("no_reply");
    const { suppliers, quotes } = await getSourcing(db, id);
    expect(suppliers[0]).toMatchObject({ status: "no_reply", followUpOn: undefined });
    expect(quotes[0]!.status).toBe("no_reply");
  });

  it("lets the team add and remove suppliers by hand", async () => {
    const { id } = await newEnquiry([["Ashwagandha extract", 50]]);
    await refreshMatches(db, id, catalog);
    expect((await getSourcing(db, id)).suppliers).toHaveLength(0);
    expect(await addSupplier(db, id, ids.s42, undefined, "x")).toBe(true);
    expect((await getSourcing(db, id)).quotes[0]!.match).toBe("manual");
    expect(await removeSupplier(db, id, ids.s42, "x")).toBe(true);
    await refreshMatches(db, id, catalog);
    expect((await getSourcing(db, id)).suppliers).toHaveLength(0);
  });
});

describe("buyer side", () => {
  it("moves to Quoted when the quote is sent and sets the buyer follow-up", async () => {
    const { id, reference } = await newEnquiry([["Niacinamide", 25]]);
    await saveSettings(db, { buyerFollowUpDays: 4, supplierFollowUpDays: 99 as number }, "x");
    expect((await getSettings(db)).buyerFollowUpDays).toBe(4);
    expect((await getSettings(db)).supplierFollowUpDays).toBe(2);
    await setBuyerStep(db, id, "quote_sent", true, "x", new Date("2026-12-21T10:00:00+05:30"));
    const enquiry = (await getEnquiry(db, reference))!;
    expect(enquiry).toMatchObject({ stage: "quoted", buyerFollowUpOn: "2026-12-25" });
    await saveSettings(db, { buyerFollowUpDays: 3 }, "x");
  });

  it("records a partial order as won, with the missing products lost and their reason", async () => {
    const { id, reference } = await newEnquiry([
      ["Niacinamide", 25],
      ["Hyaluronic acid", 1],
    ]);
    const [nia, ha] = (await getEnquiry(db, reference))!.productRows;
    const result = await recordOutcome(
      db,
      id,
      [
        { productId: nia!.id, won: true, reason: "" },
        { productId: ha!.id, won: false, reason: "Bought elsewhere" },
      ],
      45000,
      "x",
    );
    expect(result).toBe("won");
    const enquiry = (await getEnquiry(db, reference))!;
    expect(enquiry).toMatchObject({ stage: "won", orderValue: 45000 });
    expect(enquiry.productRows.map((p) => [p.outcome, p.lostReason])).toEqual([
      ["won", ""],
      ["lost", "Bought elsewhere"],
    ]);
    expect(enquiry.buyerSteps).toContain("po_received");
  });

  it("keeps notes, calls and stage changes on the timeline", async () => {
    const { id } = await newEnquiry([["Niacinamide", 1]]);
    await addEntry(
      db,
      id,
      { type: "call", side: "buyer", text: "Cosmetic grade is fine." },
      "Founder",
    );
    await setStage(db, id, "lost", "Founder", { lostReason: "Price" });
    const events = await listEvents(db, id);
    expect(events.map((e) => e.type)).toEqual(["status_change", "call", "registered"]);
    expect(events[0]).toMatchObject({
      fromStatus: "registered",
      toStatus: "lost",
      note: "Reason: Price",
    });
  });
});

describe("lists, counts and dashboard", () => {
  it("filters enquiries and counts stages", async () => {
    const counts = await stageCounts(db);
    expect(counts.total).toBeGreaterThan(5);
    expect(counts.byStage.sourcing).toBeGreaterThan(0);
    const { rows, total } = await listEnquiries(db, { stage: "sourcing" });
    expect(total).toBe(counts.byStage.sourcing);
    expect(rows.every((r) => r.stage === "sourcing")).toBe(true);
    expect((await listEnquiries(db, { query: "Ceramide" })).rows.length).toBeGreaterThan(0);
    expect((await listEnquiries(db, { waitingOnSuppliers: true })).total).toBeGreaterThan(0);
  });

  it("builds the dashboard", async () => {
    const dashboard = await getDashboard(db);
    const counts = await stageCounts(db);
    expect(dashboard.pipeline.sourcing.count).toBe(counts.byStage.sourcing);
    expect(dashboard.pipeline.quotesIn).toBe(counts.byStage.quotes_in);
    expect(dashboard.pipeline.registered).toBe(counts.byStage.registered);
    const { rows } = await listEnquiries(db, { stage: "active" });
    expect(rows.length).toBeGreaterThan(0);
    expect(nextStep(rows[0]!).text).toBeTruthy();
  });

  it("lists catalogue and unlisted ingredients with supplier counts", async () => {
    const rows = await listIngredients(
      db,
      products.map((p) => ({ ...p, categoryId: p.category, categoryLabel: p.category })),
    );
    expect(rows.find((r) => r.key === "niacinamide")).toMatchObject({
      onWebsite: true,
      suppliers: 2,
    });
    expect(rows.find((r) => r.key.startsWith("x:"))).toMatchObject({
      onWebsite: false,
      suppliers: 1,
    });
    expect(
      (
        await listIngredients(
          db,
          products.map((p) => ({ ...p, categoryId: p.category, categoryLabel: "" })),
          { query: "vitamin b3" },
        )
      ).map((r) => r.key),
    ).toEqual(["niacinamide"]);
  });
});

describe("RFQ email", () => {
  it("shortens long product lists in the subject and flags missing details", () => {
    const content = {
      reference: "EI-ENQ-2026-10009",
      deliverTo: "",
      neededBy: "",
      supplierName: "Supplier 019",
      contactName: "",
      products: ["A", "B", "C", "D", "E"].map((name) => ({
        name,
        cas: "",
        grade: "",
        unit: "kg",
        packing: "",
      })),
    };
    expect(enquiryRfqSubject(content)).toBe("RFQ EI-ENQ-2026-10009 · A, B, C + 2 more");
    const email = renderEnquiryRfq(content, sender, company);
    expect(email.text).toContain("Delivery to: to be confirmed");
    expect(email.text).toContain("Dear Supplier 019 team,");
  });
});

// Keeps the quote type import used for clarity in the helpers above.
export type { SourcingQuote };

describe("delete, list counts and reports", () => {
  it("soft-deletes and restores an enquiry, keeping it out of lists and counts", async () => {
    const { id, reference } = await newEnquiry([["Niacinamide", 2]]);
    const before = await stageCounts(db);
    expect(await deleteEnquiry(db, id, "Founder")).toBe(true);
    expect(await deleteEnquiry(db, id, "Founder")).toBe(false);
    expect((await stageCounts(db)).total).toBe(before.total - 1);
    expect((await listEnquiries(db, {})).rows.some((r) => r.id === id)).toBe(false);
    const deleted = await listEnquiries(db, { view: "deleted" });
    expect(deleted.rows.map((r) => r.reference)).toContain(reference);
    expect(deleted.rows.find((r) => r.id === id)?.deletedBy).toBe("Founder");
    expect(await restoreEnquiry(db, id, "Founder")).toBe(true);
    expect((await stageCounts(db)).total).toBe(before.total);
    const types = (await listEvents(db, id)).map((e) => e.type);
    expect(types.slice(0, 2)).toEqual(["restored", "deleted"]);
  });

  it("counts views and follow-up groups (today, pending yesterday, overdue older)", async () => {
    const now = new Date("2026-12-26T10:00:00+05:30");
    const today = todayIso(now);
    const make = async (on: string) => {
      const { id } = await newEnquiry([["Ceramide NP", 1]]);
      await db.query(sql`UPDATE enquiries SET buyer_follow_up_on = ${on} WHERE id = ${id}`);
      return id;
    };
    const base = await listCounts(db, "all", "1", now);
    await make(today);
    await make(addDays(today, -1));
    await make(addDays(today, -5));
    const after = await listCounts(db, "all", "1", now);
    expect(after.followUps.today - base.followUps.today).toBe(1);
    expect(after.followUps.pending - base.followUps.pending).toBe(1);
    expect(after.followUps.overdue - base.followUps.overdue).toBe(1);
    expect(after.views.all - base.views.all).toBe(3);
    const pending = await listEnquiries(db, { stage: "active", followUp: "pending" }, now);
    expect(pending.rows.length).toBeGreaterThan(0);
  });

  it("builds the business report for a period", async () => {
    const period = periodDates("fy");
    const report = await getReport(db, period);
    expect(report.summary.received).toBeGreaterThan(5);
    expect(report.funnel[0]!.count).toBe(report.summary.received);
    expect(report.funnel[2]!.count).toBeGreaterThan(0);
    expect(report.funnel.every((f, i, all) => i === 0 || f.count <= all[i - 1]!.count)).toBe(true);
    expect(report.lostReasons.find((r) => r.reason === "Price")).toBeDefined();
    expect(report.suppliers.find((s) => s.name === "Supplier 027")?.asked).toBeGreaterThan(0);
    expect(report.ingredients.find((i) => i.name === "Niacinamide")?.enquiries).toBeGreaterThan(0);
    expect(report.trend).toHaveLength(12);
    expect(report.timings[0]!.count).toBeGreaterThan(0);
    const tables = reportTables(report);
    expect(tables.suppliers!.rows[0]![0]).toBe("Supplier");
    expect(durationText(0.5)).toBe("30 min");
    expect(durationText(5)).toBe("5 h");
    expect(durationText(72)).toBe("3 days");
    expect(durationText(undefined)).toBe("–");
  });

  it("works out report periods in India time, with April to March years", () => {
    const now = new Date("2027-02-10T10:00:00+05:30");
    expect(periodDates("month", now)).toEqual({ from: "2027-02-01", to: "2027-02-10" });
    expect(periodDates("last-month", now)).toEqual({ from: "2027-01-01", to: "2027-01-31" });
    expect(periodDates("quarter", now)).toEqual({ from: "2027-01-01", to: "2027-02-10" });
    expect(periodDates("fy", now)).toEqual({ from: "2026-04-01", to: "2027-02-10" });
    expect(reportPeriod({ period: "custom", from: "2026-12-31", to: "2026-12-01" }).period).toEqual(
      { from: "2026-12-01", to: "2026-12-31" },
    );
    expect(reportPeriod({ period: "custom", from: "bad" }).choice).toBe("month");
  });
});

describe("column header menus", () => {
  it("sorts by any column both ways, searches a column and suggests the top five", async () => {
    await newEnquiry([["Zinc oxide", 3]], {
      customer: { name: "Asha", organisation: "Aloe Works", email: "a@aloe.example", phone: "" },
    });
    await newEnquiry([["Urea", 3]], {
      customer: { name: "Zed", organisation: "Zest Labs", email: "z@zest.example", phone: "" },
    });
    const names = (rows: { customer: { organisation: string; name: string } }[]) =>
      rows.map((r) => (r.customer.organisation || r.customer.name).toLowerCase());
    const asc = names((await listEnquiries(db, { sort: "buyer_asc", limit: 500 })).rows);
    expect(asc).toEqual([...asc].sort());
    const desc = names((await listEnquiries(db, { sort: "buyer_desc", limit: 500 })).rows);
    expect(desc[0]).toBe("zest labs");

    const { filter } = enquiryListParams({ c_buyer: "zest", sort: "stage_desc", stage: "all" });
    expect(filter).toMatchObject({ columns: { buyer: "zest" }, sort: "stage_desc" });
    const found = await listEnquiries(db, filter);
    expect(found.rows.map((r) => r.customer.organisation)).toEqual(["Zest Labs"]);
    expect((await listEnquiries(db, { columns: { product: "zinc" } })).total).toBe(1);
    expect(enquiryListParams({ sort: "buyer_sideways" }).filter.sort).toBeUndefined();

    const products = await suggestColumn(db, "product", "n");
    expect(products.length).toBeLessThanOrEqual(5);
    expect(products[0]!.value.toLowerCase().startsWith("n")).toBe(true);
    expect(products.find((x) => x.value === "Niacinamide")!.count).toBeGreaterThan(1);
    // The column's own search is left out, other filters still apply.
    const buyers = await suggestColumn(db, "buyer", "l", { columns: { buyer: "zest" } });
    expect(buyers.map((b) => b.value)).toContain("Aloe Works");
    expect(await suggestColumn(db, "source", "email")).toEqual([
      expect.objectContaining({ value: "Email" }),
    ]);
  });
});
