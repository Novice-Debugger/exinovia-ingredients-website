import { describe, expect, it } from "vitest";
import {
  formatInr,
  lineAmount,
  marginFromPrice,
  priceFromMargin,
  quotationNumber,
  quotationTotals,
  type QuoteLine,
} from "./quotation-math";
import { renderQuotationPdf, toWinAnsi, type QuotationPdfInput } from "./quotation-pdf";

const product = (over: Partial<QuoteLine> = {}): QuoteLine => ({
  kind: "product",
  description: "Niacinamide",
  details: "Cosmetic grade · CAS 98-92-0",
  quantity: 25,
  unit: "kg",
  price: 1200,
  gstPct: 18,
  ...over,
});

describe("quotation maths", () => {
  it("works out line amounts with defaults", () => {
    expect(lineAmount(product())).toBe(30000);
    expect(lineAmount(product({ quantity: undefined, price: 99.999 }))).toBe(100);
    expect(lineAmount(product({ price: undefined }))).toBe(0);
  });

  it("totals mixed GST rates and a charge line", () => {
    const totals = quotationTotals([
      product(),
      product({ description: "Ashwagandha", quantity: 2, price: 1500.5, gstPct: 5 }),
      {
        kind: "charge",
        description: "Freight to Pune",
        details: "",
        unit: "",
        price: 2000,
        gstPct: 18,
      },
    ]);
    expect(totals.subtotal).toBe(35001);
    expect(totals.byRate).toEqual([
      { rate: 18, taxable: 32000, gst: 5760 },
      { rate: 5, taxable: 3001, gst: 150.05 },
    ]);
    expect(totals.gst).toBe(5910.05);
    expect(totals.total).toBe(40911.05);
  });

  it("converts between margin and price", () => {
    expect(priceFromMargin(1000, 12.5)).toBe(1125);
    expect(priceFromMargin(333.33, 10)).toBe(366.66);
    expect(marginFromPrice(1000, 1125)).toBe(12.5);
    expect(marginFromPrice(300, 400)).toBe(33.3);
    expect(marginFromPrice(0, 100)).toBeUndefined();
  });

  it("formats rupees with Indian grouping", () => {
    expect(formatInr(1234567.5)).toBe("₹ 12,34,567.50");
    expect(formatInr(999)).toBe("₹ 999.00");
    expect(formatInr(1250, { symbol: false })).toBe("INR 1,250.00");
    expect(formatInr(-1000)).toBe("-₹ 1,000.00");
  });

  it("numbers quotations and revisions", () => {
    expect(quotationNumber(13, 0)).toBe("EI-QT-0013");
    expect(quotationNumber(13, 1)).toBe("EI-QT-0013-R1");
    expect(quotationNumber(12345, 2)).toBe("EI-QT-12345-R2");
  });
});

const input = (lines: QuoteLine[]): QuotationPdfInput => ({
  number: "EI-QT-0013-R1",
  date: new Date("2026-12-25T10:00:00Z"),
  validUntil: "2027-01-08",
  enquiryReference: "EI-ENQ-2026-10002",
  company: {
    name: "Exinovia Ingredients",
    address: "Ahmedabad, Gujarat",
    gstin: "",
    phone: "+91 00000 00000",
    email: "contact@exinovia.com",
    website: "",
    bankDetails: "Bank: Example\nIFSC: EXAM0000001",
  },
  customer: {
    name: "Riya Mehta",
    organisation: "Serum brand",
    email: "buyer@example.com",
    phone: "",
    deliverTo: "Ahmedabad",
  },
  lines,
  terms: "Prices exclude freight unless shown.\nPayment: 100% advance.",
  notes: "COA shared with dispatch.",
});

const isPdf = (bytes: Uint8Array) => new TextDecoder().decode(bytes.slice(0, 4)) === "%PDF";

describe("quotation PDF", () => {
  it("renders many lines across pages", async () => {
    const lines = Array.from({ length: 40 }, (_, i) =>
      product({ description: `Ingredient number ${i + 1} with a fairly long descriptive name` }),
    );
    const bytes = await renderQuotationPdf(input(lines));
    expect(isPdf(bytes)).toBe(true);
    const { PDFDocument } = await import("pdf-lib");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(1);
    expect(doc.getTitle()).toBe("EI-QT-0013-R1");
  });

  it("copes with characters the standard fonts cannot draw", async () => {
    const bytes = await renderQuotationPdf(
      input([product({ description: "“Premium” ₹ grade – 99% ✓", details: "Ceramide NP — 漢字" })]),
    );
    expect(isPdf(bytes)).toBe(true);
    expect(toWinAnsi("“a” – ₹5 ✓")).toBe('"a" - INR 5 ?');
  });
});
