import { describe, expect, it } from "vitest";
import {
  createReader,
  findForward,
  findReferences,
  isAutomated,
  readCompany,
  readSenderKind,
  validCas,
} from "./reader";

const reader = createReader({
  products: [
    { slug: "allantoin", name: "Allantoin", cas: "97-59-6", category: "actives" },
    { slug: "ceramide-np", name: "Ceramide NP", cas: "100403-19-8", category: "actives" },
    {
      slug: "ascorbic-acid",
      name: "Ascorbic Acid",
      cas: "50-81-7",
      aka: ["Vitamin C"],
      category: "vitamins",
    },
    { slug: "zinc-gluconate", name: "Zinc Gluconate", cas: "4468-02-4", category: "minerals" },
    { slug: "niacinamide", name: "Niacinamide", cas: "98-92-0", category: "vitamins" },
    { slug: "hyaluronic-acid", name: "Hyaluronic Acid", aka: ["HA"], category: "actives" },
  ],
});

describe("validCas and references", () => {
  it("checks the CAS check digit", () => {
    expect(validCas("97-59-6")).toBe(true);
    expect(validCas("50-81-7")).toBe(true);
    expect(validCas("100403-19-8")).toBe(true);
    expect(validCas("97-59-5")).toBe(false);
    expect(validCas("9759-6")).toBe(false);
  });

  it("finds enquiry references", () => {
    expect(
      findReferences(
        "Re: RFQ ei-enq-2026-10023 · Niacinamide [EI-ENQ-2026-10023] EI-ENQ-2025-00001",
      ),
    ).toEqual(["EI-ENQ-2026-10023", "EI-ENQ-2025-00001"]);
    expect(findReferences("EI-ENQ-2026-123")).toEqual([]);
  });
});

describe("readEnquiry", () => {
  it("reads a direct request with a sample", () => {
    const r = reader.readEnquiry({
      subject: "Requirement: Ceramide NP 2 kg + sample",
      text: "Hi,\nWe are launching a barrier repair cream and need Ceramide NP, about 2 kg to start, and a 50 g sample first for trials. Please also share the COA and the price for 10 kg for later orders.\nDelivery to Bengaluru. Thanks.",
    });
    const order = r.products.find((p) => !p.sample);
    const sample = r.products.find((p) => p.sample);
    expect(order).toMatchObject({
      slug: "ceramide-np",
      cas: "100403-19-8",
      quantity: 2,
      unit: "kg",
      inCatalogue: true,
    });
    expect(sample).toMatchObject({ slug: "ceramide-np", quantity: 50, unit: "g" });
    expect(r.products).toHaveLength(2);
    expect(r.deliverTo).toBe("Bengaluru, Karnataka");
    expect(r.wantsCoa).toBe(true);
    expect(r.wantsSample).toBe(true);
    expect(r.likelihood).toBe("high");
    expect(r.highlights).toEqual(expect.arrayContaining(["Ceramide NP", "2 kg", "50 g"]));
  });

  it("reads grades, aliases and several products", () => {
    const r = reader.readEnquiry({
      subject: "Vitamin C 20 kg · price and COA please",
      text: "Kindly quote for ascorbic acid IP/BP grade, 20 kg, with COA. Also Zinc gluconate 5 kgs. Customer is from Surat.",
    });
    expect(r.products.map((p) => [p.slug, p.quantity, p.unit, p.grade])).toEqual([
      ["ascorbic-acid", 20, "kg", "IP/BP"],
      ["zinc-gluconate", 5, "kg", ""],
    ]);
    expect(r.deliverTo).toBe("Surat, Gujarat");
  });

  it("keeps CAS numbers that are not in the catalogue", () => {
    const r = reader.readEnquiry({
      subject: "Enquiry",
      text: "Need Kojic dipalmitate CAS 79725-98-7, 10 kg. Also CAS 97-59-6 1 MT.",
    });
    expect(r.casNumbers).toEqual(["79725-98-7", "97-59-6"]);
    expect(r.products).toEqual([
      expect.objectContaining({
        name: "Need Kojic dipalmitate",
        cas: "79725-98-7",
        quantity: 10,
        inCatalogue: false,
      }),
      expect.objectContaining({ slug: "allantoin", quantity: 1, unit: "MT" }),
    ]);
  });

  it("scores a catalogue request low", () => {
    const r = reader.readEnquiry({
      subject: "Catalogue request",
      text: "Please send your full product list.",
    });
    expect(r.products).toEqual([]);
    expect(r.likelihood).toBe("low");
  });

  it("does not take prices as quantities", () => {
    const r = reader.readEnquiry({ subject: "", text: "Niacinamide at 1250/kg is fine, 25 kg." });
    expect(r.products[0]).toMatchObject({ quantity: 25, unit: "kg" });
  });
});

describe("findForward", () => {
  it("finds the customer in a forwarded chain", () => {
    const m = {
      subject: "Fwd: Requirement – Allantoin 25 kg",
      fromName: "Partner Business",
      fromEmail: "team@partner.example",
      text: [
        "Hi team, we got this requirement from our customer but we don't deal in this product.",
        "",
        "---------- Forwarded message ---------",
        "From: Haircare Brand <buyer@haircare.example>",
        "Date: 23 Dec 2026",
        "Subject: Requirement – Allantoin 25 kg",
        "",
        "Dear sir, we need Allantoin, cosmetic grade, 25 kg, for a scalp serum. Please share price with COA, delivery to Surat.",
      ].join("\n"),
    };
    const f = findForward(m);
    expect(f.forwarded).toBe(true);
    expect(f.by).toEqual({ name: "Partner Business", email: "team@partner.example" });
    expect(f.original).toMatchObject({ name: "Haircare Brand", email: "buyer@haircare.example" });
    const r = reader.readEnquiry({ subject: m.subject, text: f.original!.text });
    expect(r.products).toEqual([
      expect.objectContaining({ slug: "allantoin", quantity: 25, unit: "kg", grade: "Cosmetic" }),
    ]);
    expect(r.deliverTo).toBe("Surat, Gujarat");
  });

  it("is not forwarded for a plain message", () => {
    expect(
      findForward({ subject: "Re: price", fromName: "A", fromEmail: "a@x.example", text: "Hi" }),
    ).toEqual({ forwarded: false });
  });
});

describe("isAutomated", () => {
  const base = { fromEmail: "buyer@brand.example", subject: "Requirement", headers: {} };
  it("skips automated mail", () => {
    expect(isAutomated(base)).toBe(false);
    expect(isAutomated({ ...base, fromEmail: "no-reply@portal.example" })).toBe(true);
    expect(isAutomated({ ...base, fromEmail: "mailer-daemon@googlemail.com" })).toBe(true);
    expect(isAutomated({ ...base, headers: { "list-unsubscribe": "<mailto:x>" } })).toBe(true);
    expect(isAutomated({ ...base, headers: { "auto-submitted": "auto-replied" } })).toBe(true);
    expect(isAutomated({ ...base, headers: { "auto-submitted": "no" } })).toBe(false);
    expect(isAutomated({ ...base, headers: { precedence: "bulk" } })).toBe(true);
    expect(isAutomated({ ...base, subject: "Automatic reply: Requirement" })).toBe(true);
    expect(isAutomated({ ...base, subject: "Undeliverable: RFQ" })).toBe(true);
  });
});

describe("readSupplierReply", () => {
  const products = [
    { id: "1", name: "Niacinamide", cas: "98-92-0" },
    { id: "2", name: "Hyaluronic Acid", cas: "" },
  ];

  it("reads a single product's price, lead time and MOQ", () => {
    const r = reader.readSupplierReply(
      {
        subject: "Re: RFQ EI-ENQ-2026-10002 · Niacinamide",
        text: "Dear sir,\nOur best price is Rs. 1,250 per kg ex-works. Lead time 5-7 days. MOQ 25 kg.\n\nOn Tue, 22 Dec 2026, Exinovia <contact@exinovia.com> wrote:\n> Please quote 25 kg at INR 999/kg",
      },
      [products[0]!],
    );
    expect(r.overall).toMatchObject({
      price: 1250,
      currency: "INR",
      priceUnit: "kg",
      leadDays: 7,
      moqKg: 25,
      notAvailable: false,
    });
    expect(r.perProduct[0]).toMatchObject({ productId: "1", price: 1250 });
    expect(r.references).toEqual(["EI-ENQ-2026-10002"]);
  });

  it("assigns figures per product and reads 'not available'", () => {
    const r = reader.readSupplierReply(
      {
        subject: "Quotation",
        text: "Niacinamide: ₹ 1,240/kg, ready stock\nHyaluronic acid: regret, not available at present.\n\nPayment 100% advance. Dispatch within 2 weeks.",
      },
      products,
    );
    expect(r.perProduct[0]).toMatchObject({ productId: "1", price: 1240, leadDays: 0 });
    expect(r.perProduct[1]).toMatchObject({ productId: "2", notAvailable: true });
    expect(r.perProduct[1]!.price).toBeUndefined();
    expect(r.overall.price).toBe(1240);
    expect(r.overall.leadDays).toBe(14);
  });

  it("reads Indian digit grouping", () => {
    expect(
      reader.readSupplierReply({ subject: "", text: "Total ₹ 1,25,000 for 100 kg" }, []).overall
        .price,
    ).toBe(125000);
  });

  it("reads USD and suffix forms", () => {
    expect(
      reader.readSupplierReply({ subject: "", text: "USD 12.5/kg CIF" }, []).overall,
    ).toMatchObject({
      price: 12.5,
      currency: "USD",
    });
    expect(
      reader.readSupplierReply({ subject: "", text: "Rate 1250/- per kg" }, []).overall.price,
    ).toBe(1250);
    expect(
      reader.readSupplierReply({ subject: "", text: "Offer @ 980 per litre" }, []).overall,
    ).toMatchObject({
      price: 980,
      priceUnit: "litre",
    });
  });
});

describe("readCompany", () => {
  it("reads a signature", () => {
    const c = readCompany({
      fromName: "Ramesh Patel",
      fromEmail: "sales@shreechem.example",
      text: "Please find our price list attached.\n\nRegards,\nRamesh Patel\nShree Chemicals Pvt. Ltd.\nGIDC, Ankleshwar\nMobile: +91 98250 12345\nGSTIN: 24AAACS1234F1Z5",
    });
    expect(c).toEqual({
      company: "Shree Chemicals Pvt. Ltd.",
      contact: "Ramesh Patel",
      phone: "+91 98250 12345",
      gstin: "24AAACS1234F1Z5",
      city: "Ankleshwar",
      state: "Gujarat",
      email: "sales@shreechem.example",
    });
  });

  it("falls back to the email domain", () => {
    const c = readCompany({ fromName: "", fromEmail: "info@herbal-oils.example", text: "Hi" });
    expect(c.company).toBe("Herbal Oils");
    expect(readCompany({ fromName: "A", fromEmail: "a@gmail.com", text: "Hi" }).company).toBe("");
  });
});

describe("readSenderKind", () => {
  it("sorts buyers, suppliers and manufacturers, with requests for prices as buyers", () => {
    expect(
      readSenderKind({ subject: "Requirement", text: "Kindly quote for 25 kg Niacinamide." }),
    ).toBe("buyer");
    expect(
      readSenderKind({
        subject: "Introduction",
        text: "We are a leading manufacturer of amino acids.",
      }),
    ).toBe("manufacturer");
    expect(
      readSenderKind({ subject: "Offer", text: "Please find attached our latest price list." }),
    ).toBe("supplier");
    expect(readSenderKind({ subject: "Hello", text: "See attached.", hasPriceList: true })).toBe(
      "supplier",
    );
    expect(readSenderKind({ subject: "Hello", text: "Do you have this in stock?" })).toBe("buyer");
    expect(
      readSenderKind({
        subject: "We are manufacturers of",
        text: "Please quote for HA, we need 5 kg.",
      }),
    ).toBe("buyer");
  });
});
