import { strToU8, zipSync } from "fflate";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createPGliteDb, sql, type Db } from "@/lib/admin/db";
import { getCatalog } from "@/lib/catalog";
import {
  allClaudeFieldIds,
  buyerFieldIds,
  docxText,
  fileBlock,
  readDocumentWithClaude,
  readDocumentWithRules,
  readEmailWithClaude,
  toReading,
  type ClaudeCall,
  type ClaudeEmailOutput,
} from "./claude";
import {
  acceptEmail,
  claudeMonth,
  ingredientsFromForm,
  keptFields,
  readPendingEmails,
  readingOf,
  rulesReading,
} from "./claude-capture";
import { crmReader } from "./catalog";
import { getEmail, ingestMessage, setSenderKind, type IngestContext } from "./emails";
import { columnValues, getEnquiry, listEnquiries } from "./enquiries";
import type { ParsedMessage } from "./mail/parse";
import { enquiryListParams } from "./query";
import { getSettings, saveSettings } from "./settings";
import { checkIngredients } from "./supplier-documents";

const field = (value: string, confidence: "sure" | "check" | "missing" = "sure") => ({
  value,
  confidence: value ? confidence : ("missing" as const),
});

const buyerOutput = (over: Partial<ClaudeEmailOutput> = {}): ClaudeEmailOutput => ({
  type: "buyer_fresh",
  summary: "New buyer, niacinamide 25 kg for a serum, delivery to Pune.",
  buyer: {
    company: field("Serum Labs Pvt Ltd"),
    poc: field("Purchase team"),
    designation: field("Purchase Manager"),
    email: field("buyer@serumlabs.example"),
    phone: field("+91 90000 00001", "check"),
    city: field("Pune"),
    documents: field("COA"),
    deliveryDate: field("by 10 Jan"),
    targetPrice: field(""),
    referrerBusiness: field(""),
    referrerEmail: field(""),
  },
  products: [
    {
      name: "Niacinamide",
      cas: "98-92-0",
      grade: "Cosmetic",
      quantity: 25,
      unit: "kg",
      sample: false,
      confidence: "sure",
    },
  ],
  supplier: { company: "", contact: "", email: "", phone: "", city: "", gstin: "" },
  ingredients: [],
  checks: ["Phone number is partly hidden."],
  ...over,
});

const fakeCall = (out: unknown): ClaudeCall => vi.fn(async () => out as never);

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

let db: Db;
let ctx: IngestContext;
const user = { id: "1", name: "Tester", email: "contact@exinovia.com" };
beforeAll(async () => {
  vi.spyOn(console, "info").mockImplementation(() => {});
  db = await createPGliteDb();
  ctx = {
    origin: "upload",
    mailbox: "",
    actor: "test",
    settings: await getSettings(db),
    reader: crmReader(),
  };
  const [owner] = await db.query(sql`SELECT id FROM admin_users ORDER BY id LIMIT 1`);
  if (owner) user.id = String(owner.id);
}, 60_000);
afterAll(() => vi.restoreAllMocks());

describe("Claude's answer in the CRM", () => {
  it("counts the buyer fields read and keeps only the fields switched on", () => {
    const all = toReading(buyerOutput(), allClaudeFieldIds, { model: "m", attachmentsRead: 1 });
    expect(all.of).toBe(12);
    // Target price and referrer are not in the email.
    expect(all.read).toBe(10);
    expect(all.fields.phone?.confidence).toBe("check");
    expect(all.fields.targetPrice?.confidence).toBe("missing");
    expect(all.fields.enquiryType?.value).toBe("fresh");

    const some = toReading(buyerOutput(), ["company", "email", "products"], {
      model: "m",
      attachmentsRead: 0,
    });
    expect(some.of).toBe(3);
    expect(some.read).toBe(3);
    expect(some.fields.phone).toBeUndefined();
  });

  it("keeps a supplier's ingredients and no buyer fields", () => {
    const r = toReading(
      buyerOutput({
        type: "supplier",
        ingredients: [{ name: "Glycerin", cas: "56-81-5", grade: "IP", pack: "50 kg drum" }],
        supplier: {
          company: "Solvent Co",
          contact: "Sales",
          email: "sales@solvent.example",
          phone: "",
          city: "Ahmedabad",
          gstin: "",
        },
      }),
      allClaudeFieldIds,
      { model: "m", attachmentsRead: 0 },
    );
    expect(r.ingredients).toHaveLength(1);
    expect(r.products).toHaveLength(0);
    expect(r.fields.company).toBeUndefined();
    expect(r.supplier?.company).toBe("Solvent Co");
  });

  it("sends the email and readable attachments to Claude", async () => {
    const call = fakeCall(buyerOutput());
    const reading = await readEmailWithClaude(
      {
        fromName: "Purchase team",
        fromEmail: "buyer@serumlabs.example",
        to: ["contact@exinovia.com"],
        subject: "Niacinamide 25 kg",
        body: "Please quote niacinamide 25 kg.",
        sentAt: new Date(),
      },
      [
        { name: "brief.pdf", content: new Uint8Array([37, 80, 68, 70]) },
        { name: "logo.svg", content: new Uint8Array([1]) },
      ],
      { model: "claude-sonnet-5-6", fields: buyerFieldIds, call },
    );
    expect(reading.by).toBe("claude");
    expect(reading.attachmentsRead).toBe(1);
    const request = vi.mocked(call).mock.calls[0]![0];
    expect(request.model).toBe("claude-sonnet-5-6");
    expect(request.content[0]).toMatchObject({ type: "document" });
    expect(JSON.stringify(request.content.at(-1))).toContain("Niacinamide 25 kg");
  });
});

describe("supplier documents", () => {
  it("reads Word text and turns files into blocks Claude can read", () => {
    const docx = zipSync({
      "word/document.xml": strToU8(
        "<w:document><w:body><w:p><w:r><w:t>Glycerin IP</w:t></w:r></w:p><w:p><w:r><w:t>Acetone &amp; IPA</w:t></w:r></w:p></w:body></w:document>",
      ),
    });
    expect(docxText(docx)).toBe("Glycerin IP\nAcetone & IPA");
    expect(fileBlock({ name: "list.docx", content: docx })).toMatchObject({
      type: "document",
      source: { type: "text" },
    });
    expect(fileBlock({ name: "photo.JPG", content: new Uint8Array([1]) })).toMatchObject({
      type: "image",
    });
    expect(fileBlock({ name: "notes.exe", content: new Uint8Array([1]) })).toBeUndefined();
  });

  it("reads a CSV price list without Claude, and explains PDFs need Claude", () => {
    const csv = strToU8("Product,CAS,Price\nGlycerin,56-81-5,120\nAcetone,67-64-1,90\n");
    const read = readDocumentWithRules({ name: "list.csv", content: csv });
    expect(read.ingredients.map((i) => i.name)).toEqual(["Glycerin", "Acetone"]);
    const pdf = readDocumentWithRules({ name: "list.pdf", content: new Uint8Array([1]) });
    expect(pdf.ingredients).toHaveLength(0);
    expect(pdf.error).toMatch(/Claude/);
  });

  it("tidies Claude's list of a document's ingredients", async () => {
    const call = fakeCall({
      title: "SOLVENT CO",
      subtitle: "Price list 2026",
      pageCount: 2,
      ingredients: [
        {
          name: "Glycerin",
          cas: "56-81-5",
          grade: "IP",
          pack: "50 kg drum",
          page: 2,
          line: "Glycerin IP 99.5% 56-81-5 50 kg drum",
          check: "",
        },
      ],
    });
    const doc = await readDocumentWithClaude(
      { name: "list.pdf", content: new Uint8Array([37, 80, 68, 70]) },
      { model: "claude-sonnet-5-6", call },
    );
    expect(doc.pageCount).toBe(2);
    expect(doc.ingredients[0]).toMatchObject({ name: "Glycerin", page: 2 });
  });

  it("marks ingredients as listed, new or a possible duplicate", async () => {
    const listed = getCatalog().products.find((p) => p.cas)!;
    const found = await checkIngredients(db, [
      { name: listed.name, cas: "", grade: "", pack: "", page: 1, line: "", check: "" },
      { name: "Zyxonium blend 7", cas: "", grade: "", pack: "", page: 1, line: "", check: "" },
      {
        name: "Another name for it",
        cas: listed.cas!,
        grade: "",
        pack: "",
        page: 1,
        line: "",
        check: "",
      },
    ]);
    expect(found.map((f) => f.status)).toEqual(["listed", "new", "duplicate"]);
    expect(found[2]!.listedName).toBe(listed.name);
  });

  it("reads the chosen ingredients posted by the page", () => {
    const data = new FormData();
    data.set(
      "ingredients",
      JSON.stringify([{ name: " Glycerin ", cas: "56-81-5" }, { name: "" }, "x"]),
    );
    expect(ingredientsFromForm(data)).toEqual([
      { name: "Glycerin", cas: "56-81-5", grade: "", pack: "" },
    ]);
    data.set("ingredients", "not json");
    expect(ingredientsFromForm(data)).toEqual([]);
  });
});

describe("Potential new with Claude capture", () => {
  it("shows the rule-based reading in the same shape when Claude has not read it", async () => {
    const r = await ingestMessage(
      db,
      message({
        fromName: "Buyer One",
        fromEmail: "one@buyer.example",
        subject: "Requirement: Niacinamide 25 kg",
        text: "Dear sir, please quote Niacinamide 25 kg with COA, delivery to Pune.",
      }),
      { ...ctx, captureOnly: true },
    );
    const email = (await getEmail(db, r.id))!;
    const reading = readingOf(email, ctx.settings);
    expect(reading.by).toBe("rules");
    expect(reading.type).toBe("buyer_fresh");
    expect(reading.of).toBe(12);
    expect(reading.read).toBeGreaterThan(0);
    expect(rulesReading(email, ["email"]).of).toBe(1);
  });

  it("reads waiting emails once, then accepts a buyer as an enquiry", async () => {
    const r = await ingestMessage(
      db,
      message({
        fromName: "Purchase team",
        fromEmail: "buyer@serumlabs.example",
        subject: "Niacinamide 25 kg",
        text: "Please quote niacinamide 25 kg with COA. Delivery Pune by 10 Jan.",
      }),
      { ...ctx, captureOnly: true },
    );
    const call = fakeCall(buyerOutput());
    const settings = await getSettings(db);
    const done = await readPendingEmails(db, settings, { call, limit: 10 });
    expect(done).toBeGreaterThanOrEqual(1);
    const again = await readPendingEmails(db, settings, { call, limit: 10 });
    expect(again).toBe(0);
    const email = (await getEmail(db, r.id))!;
    expect(email.reading.claude?.by).toBe("claude");
    expect(email.reading.claude?.read).toBe(10);

    const result = await acceptEmail(db, email, settings, user, { sendAck: false });
    expect(result.ok && result.kind).toBe("enquiry");
    if (!result.ok || result.kind !== "enquiry") return;
    const enquiry = await getEnquiry(db, result.reference);
    expect(enquiry?.customer.organisation).toBe("Serum Labs Pvt Ltd");
    expect(enquiry?.customer.email).toBe("buyer@serumlabs.example");
    expect(enquiry?.deliverTo).toBe("Pune");
    expect(enquiry?.products.map((p) => p.name)).toContain("Niacinamide");
    const month = await claudeMonth(db);
    expect(month.read).toBeGreaterThanOrEqual(1);
    expect(month.keptPct).toBe(100);
    // Accepting twice does nothing.
    const twice = await acceptEmail(db, (await getEmail(db, r.id))!, settings, user, {
      sendAck: false,
    });
    expect(twice.ok).toBe(false);
  });

  it("adds a supplier with its ingredients, and sets aside a non-enquiry", async () => {
    const settings = await getSettings(db);
    const s = await ingestMessage(
      db,
      message({
        fromName: "Solvent Co",
        fromEmail: "sales@solvent.example",
        subject: "Introduction · solvent distributor, price list attached",
        text: "We are a distributor of glycerin and acetone. Price list attached.",
      }),
      { ...ctx, captureOnly: true },
    );
    await readPendingEmails(db, settings, {
      limit: 10,
      call: fakeCall(
        buyerOutput({
          type: "supplier",
          summary: "Distributor in Ahmedabad · 2 ingredients",
          supplier: {
            company: "Solvent Co",
            contact: "Sales",
            email: "sales@solvent.example",
            phone: "",
            city: "Ahmedabad",
            gstin: "",
          },
          ingredients: [
            { name: "Glycerin", cas: "56-81-5", grade: "IP", pack: "50 kg drum" },
            { name: "Acetone", cas: "67-64-1", grade: "AR", pack: "25 kg drum" },
          ],
        }),
      ),
    });
    const supplierEmail = (await getEmail(db, s.id))!;
    const added = await acceptEmail(db, supplierEmail, settings, user, { sendAck: false });
    expect(added.ok && added.kind === "supplier" && added.ingredients).toBe(2);
    expect((await getEmail(db, s.id))?.category).toBe("supplier");

    const n = await ingestMessage(
      db,
      message({
        fromName: "Courier",
        fromEmail: "updates@courier.example",
        subject: "Shipment update for order 4471",
        text: "Your shipment is on the way.",
      }),
      { ...ctx, captureOnly: true },
    );
    await readPendingEmails(db, settings, {
      limit: 10,
      call: fakeCall(buyerOutput({ type: "not_enquiry", summary: "Courier tracking update" })),
    });
    const skipped = await acceptEmail(db, (await getEmail(db, n.id))!, settings, user, {
      sendAck: false,
    });
    expect(skipped.ok && skipped.kind).toBe("skipped");
    expect((await getEmail(db, n.id))?.category).not.toBe("potential");
  });

  it("follows a correction of the type, and counts fields kept after editing", async () => {
    const r = await ingestMessage(
      db,
      message({
        fromName: "Maker",
        fromEmail: "maker@example.com",
        subject: "Catalogue",
        text: "We manufacture herbal extracts.",
      }),
      { ...ctx, captureOnly: true },
    );
    await readPendingEmails(db, await getSettings(db), {
      limit: 10,
      call: fakeCall(buyerOutput({ type: "manufacturer" })),
    });
    await setSenderKind(db, r.id, "buyer");
    expect((await getEmail(db, r.id))?.reading.claude?.type).toBe("buyer_fresh");

    const reading = toReading(buyerOutput(), allClaudeFieldIds, { model: "m", attachmentsRead: 0 });
    expect(
      keptFields(reading, {
        company: "Serum Labs Pvt Ltd",
        poc: "Someone else",
        email: "buyer@serumlabs.example",
        phone: "+91 90000 00001",
        city: "Pune",
        products: ["Niacinamide"],
      }),
    ).toBe(11);
  });

  it("does nothing on arrival when reading on arrival is off", async () => {
    await saveSettings(db, { claudeOnArrival: false }, "t");
    const settings = await getSettings(db);
    expect(settings.claudeOnArrival).toBe(false);
    expect(await readPendingEmails(db, settings, { call: fakeCall(buyerOutput()) })).toBe(0);
    await saveSettings(
      db,
      { claudeOnArrival: true, claudeFields: ["email", "bogus"] as never },
      "t",
    );
    // An unknown field makes the list invalid, so the saved list is unchanged.
    expect((await getSettings(db)).claudeFields).toEqual(allClaudeFieldIds);
    await saveSettings(
      db,
      { claudeFields: ["email", "products"], claudeModel: "claude-opus-5-6" },
      "t",
    );
    const saved = await getSettings(db);
    expect(saved.claudeFields).toEqual(["email", "products"]);
    expect(saved.claudeModel).toBe("claude-opus-5-6");
  });
});

describe("column tick lists", () => {
  it("lists a column's values and filters the list to the ticked ones", async () => {
    const values = await columnValues(db, "buyer", "", {});
    expect(values.map((v) => v.value)).toContain("Serum Labs Pvt Ltd");
    const { filter } = enquiryListParams({
      stage: "all",
      v_buyer: "Serum Labs Pvt Ltd\nNobody Ltd",
    });
    expect(filter.values?.buyer).toEqual(["Serum Labs Pvt Ltd", "Nobody Ltd"]);
    const { rows } = await listEnquiries(db, filter);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.customer.organisation === "Serum Labs Pvt Ltd")).toBe(true);
    const none = await listEnquiries(db, { ...filter, values: { buyer: ["Nobody Ltd"] } });
    expect(none.total).toBe(0);
  });
});
