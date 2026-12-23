import { beforeAll, describe, expect, it } from "vitest";
import { createPGliteDb, type Db } from "./db";
import { createIngredientMatcher } from "./ingredient-match";
import {
  applyImport,
  claimPendingImport,
  fieldForHeader,
  parseCsv,
  parseSupplierRows,
  planImport,
  readSpreadsheet,
  savePendingImport,
} from "./supplier-import";
import { suppliersToCsv, supplierTemplateCsv } from "./supplier-export";
import {
  normaliseCertification,
  parseLeadDays,
  parseMoqKg,
  parseSupplierType,
} from "./supplier-values";
import {
  addSupplierIngredient,
  createSupplier,
  deleteSupplier,
  getSupplier,
  listSuppliers,
  supplierFacets,
  listSuppliersWithIngredients,
  parseSupplierForm,
  parseTermsForm,
  updateSupplierIngredient,
  DuplicateIngredientError,
  type SupplierInput,
} from "./suppliers";

const matcher = createIngredientMatcher([
  { slug: "ashwagandha-extract", name: "Ashwagandha Extract", aka: ["Withania somnifera extract"] },
  { slug: "vitamin-c", name: "Vitamin C", aka: ["Ascorbic acid"] },
]);

const base: SupplierInput = {
  name: "Acme Botanicals",
  type: "manufacturer",
  status: "active",
  contactName: "",
  email: "sales@acme.example",
  extraEmails: "",
  phone: "",
  website: "",
  gstin: "",
  address: "",
  city: "Pune",
  state: "Maharashtra",
  country: "India",
  certifications: ["GMP", "Halal"],
  rating: 4,
  paymentTerms: "",
  notes: "",
};

let db: Db;
beforeAll(async () => {
  db = await createPGliteDb();
}, 60_000);

const form = (values: Record<string, string | string[]>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) for (const item of [v].flat()) data.append(k, item);
  return data;
};

describe("value parsing", () => {
  it("reads minimum orders, lead times, types and certifications loosely", () => {
    expect(parseMoqKg("25 kg")).toBe(25);
    expect(parseMoqKg("500 g")).toBe(0.5);
    expect(parseMoqKg("1 MT")).toBe(1000);
    expect(parseLeadDays("2 weeks")).toBe(14);
    expect(parseLeadDays("7-10 days")).toBe(10);
    expect(parseSupplierType("Trader")).toBe("supplier");
    expect(parseSupplierType("Mfr")).toBe("manufacturer");
    expect(normaliseCertification("iso 22000:2018")).toBe("ISO 22000");
    expect(normaliseCertification("Organic (NPOP)")).toBe("Organic");
  });

  it("links names and alternative names to the catalogue, keeps others as free text", () => {
    expect(matcher.resolve("ascorbic  ACID")).toEqual({
      key: "vitamin-c",
      slug: "vitamin-c",
      name: "Vitamin C",
    });
    expect(matcher.resolve("Moringa powder")).toEqual({
      key: "x:moringa powder",
      name: "Moringa powder",
    });
  });
});

describe("forms", () => {
  it("validates supplier details", () => {
    expect(parseSupplierForm(form({ name: "" })).error).toMatch(/name/);
    expect(parseSupplierForm(form({ name: "X", gstin: "123" })).error).toMatch(/GSTIN/);
    expect(parseSupplierForm(form({ name: "X", extraEmails: "a@b.co, nope" })).error).toMatch(
      /nope/,
    );
    const ok = parseSupplierForm(
      form({
        name: " X  Ltd ",
        website: "x.example",
        certifications: ["GMP", "FSSAI"],
        otherCertifications: "BRC",
        rating: "5",
      }),
    );
    expect(ok.input).toMatchObject({
      name: "X Ltd",
      website: "https://x.example",
      certifications: ["GMP", "FSSAI", "BRC"],
      rating: 5,
    });
  });

  it("validates ingredient terms", () => {
    expect(parseTermsForm(form({ price: "abc" })).error).toMatch(/Price/);
    expect(
      parseTermsForm(form({ price: "1,250", moqKg: "25", leadTimeDays: "7" })).terms,
    ).toMatchObject({ price: 1250, moqKg: 25, leadTimeDays: 7, currency: "INR", priceUnit: "kg" });
  });
});

describe("suppliers", () => {
  it("stores suppliers and ingredient offers, and filters by ingredient", async () => {
    const acme = await createSupplier(db, base, "Tester");
    const other = await createSupplier(
      db,
      {
        ...base,
        name: "Zen Naturals",
        email: "",
        rating: 3,
        certifications: ["Kosher"],
        city: "Indore",
        state: "Madhya Pradesh",
      },
      "Tester",
    );
    await addSupplierIngredient(
      db,
      acme,
      matcher.resolve("Ashwagandha Extract")!,
      {
        grade: "5%",
        price: 1800,
        currency: "INR",
        priceUnit: "kg",
        moqKg: 25,
        leadTimeDays: 7,
        notes: "",
      },
      "Tester",
    );
    await addSupplierIngredient(
      db,
      other,
      matcher.resolve("Withania somnifera extract")!,
      { grade: "2.5%", price: 1500, currency: "INR", priceUnit: "kg", notes: "" },
      "Tester",
    );
    await addSupplierIngredient(
      db,
      other,
      matcher.resolve("Moringa powder")!,
      { grade: "", currency: "INR", priceUnit: "kg", notes: "" },
      "Tester",
    );

    const ashwagandha = await listSuppliers(db, {
      ingredient: matcher.resolve("ashwagandha extract"),
    });
    expect(ashwagandha.map((s) => s.name).sort()).toEqual(["Acme Botanicals", "Zen Naturals"]);
    expect(ashwagandha.find((s) => s.name === "Zen Naturals")!.matches[0]).toMatchObject({
      grade: "2.5%",
      price: 1500,
    });

    expect(
      (await listSuppliers(db, { ingredient: matcher.resolve("moringa") })).map((s) => s.name),
    ).toEqual(["Zen Naturals"]);
    expect((await listSuppliers(db, { certification: "Halal" })).map((s) => s.name)).toEqual([
      "Acme Botanicals",
    ]);
    expect((await listSuppliers(db, { location: "madhya" })).map((s) => s.name)).toEqual([
      "Zen Naturals",
    ]);
    expect((await listSuppliers(db, { minRating: 4 })).map((s) => s.name)).toEqual([
      "Acme Botanicals",
    ]);
    expect(await listSuppliers(db, { query: "100%" })).toEqual([]);

    // Counts for the filter menus.
    const facets = await supplierFacets(db);
    expect(facets.ingredients.find((i) => i.slug === "ashwagandha-extract")?.count).toBe(2);
    expect(facets.locations.find((l) => l.label === "Madhya Pradesh")?.count).toBe(1);
    expect(facets.certifications.Kosher).toBe(1);
    expect(facets.ratings["3"]).toBe(1);
    expect(facets.statuses.active).toBe(2);

    // Same ingredient and grade again updates the terms instead of adding a second offer.
    await addSupplierIngredient(
      db,
      acme,
      matcher.resolve("Ashwagandha Extract")!,
      { grade: "5%", price: 1700, currency: "INR", priceUnit: "kg", notes: "" },
      "Tester",
    );
    const full = await getSupplier(db, acme);
    expect(full!.ingredients).toHaveLength(1);
    expect(full!.ingredients[0]).toMatchObject({ price: 1700, slug: "ashwagandha-extract" });

    await addSupplierIngredient(
      db,
      acme,
      matcher.resolve("Ashwagandha Extract")!,
      { grade: "2.5%", currency: "INR", priceUnit: "kg", notes: "" },
      "Tester",
    );
    const second = (await getSupplier(db, acme))!.ingredients.find((i) => i.grade === "2.5%")!;
    await expect(
      updateSupplierIngredient(
        db,
        acme,
        second.id,
        { grade: "5%", currency: "INR", priceUnit: "kg", notes: "" },
        "Tester",
      ),
    ).rejects.toBeInstanceOf(DuplicateIngredientError);

    expect(await deleteSupplier(db, other)).toBe(true);
    expect(await getSupplier(db, other)).toBeUndefined();
  });
});

describe("import", () => {
  it("finds the header row and columns by loose names", () => {
    expect(fieldForHeader("Price (INR/kg)")).toBe("price");
    expect(fieldForHeader("E-mail ID")).toBe("email");
    expect(fieldForHeader("GST No.")).toBe("gstin");
    expect(fieldForHeader("Company Name")).toBe("name");
  });

  it("parses a sheet with repeated, blank and listed rows, and reports unusable values", () => {
    const rows = parseCsv(
      [
        "Supplier list,,,,,,",
        "Company Name,E-mail ID,GST No.,Products,Grade,Price (INR/kg),MOQ",
        'Acme Botanicals,sales@acme.example,27ABCDE1234F1Z5,"Ashwagandha Extract",5%,"1,650",50 kg',
        ",,,Vitamin C,,900,1 MT",
        'Kerala Spice Co,info@kerala.example; exports@kerala.example,BADGST,"Moringa powder, Ascorbic acid",,,',
        "Nameless row,not-an-email,,,,,",
        ",,,,,,",
      ].join("\n"),
    );
    const parsed = parseSupplierRows([{ name: "sheet.csv", rows }], matcher);
    expect(parsed.columns.map((c) => c.field)).toEqual([
      "name",
      "email",
      "gstin",
      "ingredients",
      "grade",
      "price",
      "moq",
    ]);
    expect(parsed.suppliers).toHaveLength(3);
    const [acme, kerala] = parsed.suppliers;
    expect(acme!.fields).toMatchObject({ name: "Acme Botanicals", gstin: "27ABCDE1234F1Z5" });
    expect(acme!.ingredients).toEqual([
      {
        key: "ashwagandha-extract",
        slug: "ashwagandha-extract",
        name: "Ashwagandha Extract",
        terms: { grade: "5%", price: 1650, moqKg: 50 },
      },
      {
        key: "vitamin-c",
        slug: "vitamin-c",
        name: "Vitamin C",
        terms: { price: 900, moqKg: 1000 },
      },
    ]);
    expect(kerala!.fields).toMatchObject({
      email: "info@kerala.example",
      extraEmails: "exports@kerala.example",
    });
    expect(kerala!.ingredients.map((i) => i.key)).toEqual(["x:moringa powder", "vitamin-c"]);
    expect(parsed.problems.join("\n")).toMatch(/BADGST/);
    expect(parsed.problems.join("\n")).toMatch(/not-an-email/);
  });

  it("imports new suppliers, updates matching ones without deleting, and round-trips the export", async () => {
    const fresh = await createPGliteDb();
    const existing = await createSupplier(
      fresh,
      {
        ...base,
        name: "Acme Botanicals Pvt Ltd",
        email: "old@acme.example",
        gstin: "27ABCDE1234F1Z5",
        notes: "Keep me",
      },
      "Tester",
    );
    const sheet = parseCsv(
      [
        "Supplier name,Email,GSTIN,Certifications,Ingredient,Price,Lead time",
        "ACME (new name),sales@acme.example,27ABCDE1234F1Z5,ISO 22000:2018,Ashwagandha Extract,1600,2 weeks",
        "New Co,hello@new.example,,,Vitamin C,,",
      ].join("\n"),
    );
    const parsed = parseSupplierRows([{ name: "s.csv", rows: sheet }], matcher);
    const plan = await planImport(fresh, parsed);
    expect(plan).toMatchObject({ newSuppliers: 1, updatedSuppliers: 1, ingredientOffers: 2 });

    await savePendingImport(fresh, "abc", parsed, "Tester");
    const claimed = await claimPendingImport(fresh, "abc");
    expect(claimed?.suppliers).toHaveLength(2);
    expect(await claimPendingImport(fresh, "abc")).toBeUndefined();
    await applyImport(fresh, claimed!, "Tester");

    const acme = (await getSupplier(fresh, existing))!;
    expect(acme).toMatchObject({
      name: "ACME (new name)",
      email: "sales@acme.example",
      extraEmails: "old@acme.example",
      notes: "Keep me",
      city: "Pune",
    });
    expect(acme.certifications).toEqual(["GMP", "Halal", "ISO 22000"]);
    expect(acme.ingredients[0]).toMatchObject({
      name: "Ashwagandha Extract",
      price: 1600,
      leadTimeDays: 14,
    });

    // Export → import again changes nothing and adds nothing.
    const all = await listSuppliersWithIngredients(fresh);
    const csv = suppliersToCsv(all);
    const again = parseSupplierRows(
      readSpreadsheet("export.csv", new TextEncoder().encode(csv)),
      matcher,
    );
    expect(again.problems).toEqual([]);
    const replan = await planImport(fresh, again);
    expect(replan).toMatchObject({ newSuppliers: 0, updatedSuppliers: 2, ingredientOffers: 2 });
    await applyImport(fresh, again, "Tester");
    const after = await listSuppliersWithIngredients(fresh);
    expect(
      after.map((s) => ({
        ...s,
        updatedAt: 0,
        ingredients: s.ingredients.map((i) => ({ ...i, updatedAt: 0 })),
      })),
    ).toEqual(
      all.map((s) => ({
        ...s,
        updatedAt: 0,
        ingredients: s.ingredients.map((i) => ({ ...i, updatedAt: 0 })),
      })),
    );
  }, 60_000);

  it("reads the template and refuses unsupported files", () => {
    const parsed = parseSupplierRows(
      readSpreadsheet("t.csv", new TextEncoder().encode(supplierTemplateCsv())),
      matcher,
    );
    expect(parsed.problems).toEqual([]);
    expect(parsed.suppliers).toHaveLength(1);
    expect(parsed.suppliers[0]!.ingredients).toHaveLength(2);
    expect(() => readSpreadsheet("old.xls", new Uint8Array())).toThrow(/xlsx/);
  });
});
