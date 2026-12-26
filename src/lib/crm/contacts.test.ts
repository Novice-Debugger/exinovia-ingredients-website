import { beforeAll, describe, expect, it } from "vitest";
import { createPGliteDb, sql, type Db } from "@/lib/admin/db";
import {
  addSupplierIngredient,
  createSupplier,
  similarSupplierIngredients,
  updateSupplier,
  type SupplierInput,
} from "@/lib/admin/suppliers";
import { setEnquirySupplierContact } from "./sourcing";
import {
  addContact,
  companyForEmail,
  companyKey,
  fillSupplierFrom,
  matchStep,
  supplierProbe,
  emailDomain,
  findCompanyMatches,
  listContacts,
  mergeCustomers,
  mergeSuppliers,
  possibleDuplicates,
  removeContact,
  setPrimaryContact,
  updateContact,
  websiteDomain,
} from "./contacts";
import { createCustomer, findCustomer, linkEnquiryCustomers } from "./customers";

let db: Db;
beforeAll(async () => {
  db = await createPGliteDb();
}, 60_000);

const supplier = (over: Partial<SupplierInput>): SupplierInput => ({
  name: "Example Chem Pvt Ltd",
  type: "manufacturer",
  status: "active",
  contactName: "Sales Desk",
  email: "sales@examplechem.in",
  extraEmails: "",
  phone: "+91 98765 43210",
  website: "https://www.examplechem.in/products",
  gstin: "",
  address: "",
  city: "Vapi",
  state: "",
  country: "India",
  certifications: [],
  paymentTerms: "",
  notes: "",
  ...over,
});

const customer = (over: Record<string, string>) => ({
  type: "buyer" as const,
  name: "",
  organisation: "",
  email: "",
  phone: "",
  city: "",
  gstin: "",
  notes: "",
  ...over,
});

describe("domains and names", () => {
  it("ignores personal mail services and reduces company names", () => {
    expect(emailDomain("Buyer@Gmail.com")).toBeUndefined();
    expect(emailDomain("a@rediffmail.com")).toBeUndefined();
    expect(emailDomain("Ravi@ExampleChem.in")).toBe("examplechem.in");
    expect(websiteDomain("https://www.examplechem.in/x?y")).toBe("examplechem.in");
    expect(websiteDomain("examplechem.in")).toBe("examplechem.in");
    expect(companyKey("M/s. Example Chem Pvt. Ltd.")).toBe("examplechem");
    expect(companyKey("EXAMPLE CHEM PRIVATE LIMITED")).toBe("examplechem");
  });
});

describe("supplier contacts", () => {
  it("keeps the main contact and the copied addresses in step with the supplier", async () => {
    const id = await createSupplier(
      db,
      supplier({ extraEmails: "accounts@examplechem.in; QA@examplechem.in" }),
      "test",
    );
    let contacts = await listContacts(db, { kind: "supplier", id });
    expect(contacts.map((c) => [c.email, c.isPrimary, c.copyOnRfq])).toEqual([
      ["sales@examplechem.in", true, false],
      ["accounts@examplechem.in", false, true],
      ["qa@examplechem.in", false, true],
    ]);

    // A new person: the supplier row's copy list follows.
    const person = await addContact(
      db,
      { kind: "supplier", id },
      {
        name: "Plant Head",
        designation: "Plant head",
        email: "Plant@examplechem.in",
        phone: "",
        copyOnRfq: true,
      },
      "test",
    );
    let [row] = await db.query(sql`SELECT * FROM suppliers WHERE id = ${id}`);
    expect(row!.extra_emails).toBe(
      "plant@examplechem.in, accounts@examplechem.in, qa@examplechem.in",
    );

    // Making them the main contact changes the supplier's contact fields.
    await setPrimaryContact(db, person);
    [row] = await db.query(sql`SELECT * FROM suppliers WHERE id = ${id}`);
    expect(row!.email).toBe("plant@examplechem.in");
    expect(row!.contact_name).toBe("Plant Head");
    expect(String(row!.extra_emails)).not.toContain("plant@");

    // Editing the supplier form updates the main contact.
    await updateSupplier(
      db,
      id,
      supplier({
        contactName: "Plant Head",
        email: "plant@examplechem.in",
        phone: "02601234567",
        extraEmails: "qa@examplechem.in",
      }),
      "test",
    );
    contacts = await listContacts(db, { kind: "supplier", id });
    expect(contacts.find((c) => c.isPrimary)?.phone).toBe("02601234567");
    expect(contacts.find((c) => c.email === "accounts@examplechem.in")?.copyOnRfq).toBe(false);
    expect(contacts.find((c) => c.email === "qa@examplechem.in")?.copyOnRfq).toBe(true);

    // Two contacts cannot share an email; removing the main contact promotes another.
    const accounts = contacts.find((c) => c.email === "accounts@examplechem.in")!;
    await expect(
      updateContact(db, accounts.id, {
        name: "",
        designation: "",
        email: "qa@examplechem.in",
        phone: "",
      }),
    ).rejects.toThrow(/already has that email/);
    await removeContact(db, person);
    contacts = await listContacts(db, { kind: "supplier", id });
    expect(contacts.filter((c) => c.isPrimary)).toHaveLength(1);
    [row] = await db.query(sql`SELECT * FROM suppliers WHERE id = ${id}`);
    expect(row!.email).toBe(contacts.find((c) => c.isPrimary)!.email);
  });

  it("finds the supplier a new entry probably is", async () => {
    const byDomain = await findCompanyMatches(db, "supplier", {
      name: "Something Else",
      emails: ["director@examplechem.in"],
    });
    expect(byDomain[0]).toMatchObject({ name: "Example Chem Pvt Ltd", strong: true });
    expect(byDomain[0]!.reasons.join()).toContain("examplechem.in");

    const byName = await findCompanyMatches(db, "supplier", {
      name: "EXAMPLE CHEM PRIVATE LIMITED",
      emails: ["examplechem@gmail.com"],
    });
    expect(byName[0]).toMatchObject({ strong: false, reasons: ["same company name"] });

    // Personal mail domains never count.
    await createSupplier(
      db,
      supplier({ name: "Gmail Trader One", email: "one@gmail.com", website: "", phone: "" }),
      "test",
    );
    expect(
      await findCompanyMatches(db, "supplier", { name: "Unrelated Co", emails: ["two@gmail.com"] }),
    ).toEqual([]);
    expect(await companyForEmail(db, "supplier", "new.person@examplechem.in")).toMatchObject({
      name: "Example Chem Pvt Ltd",
      domain: "examplechem.in",
    });
  });

  it("merges a duplicate supplier, keeping both sets of contacts and ingredients", async () => {
    const keep = await createSupplier(
      db,
      supplier({ name: "Merge Labs", email: "a@mergelabs.com", website: "", gstin: "" }),
      "test",
    );
    const drop = await createSupplier(
      db,
      supplier({
        name: "Merge Labs Pvt Ltd",
        email: "b@mergelabs.com",
        website: "mergelabs.com",
        gstin: "24AAACC1206D1ZM",
        contactName: "B",
      }),
      "test",
    );
    await db.query(sql`
      INSERT INTO supplier_ingredients (supplier_id, ingredient_key, ingredient_name, grade)
      VALUES (${keep}, 'x:glycerin', 'Glycerin', ''), (${drop}, 'x:glycerin', 'Glycerin', ''),
        (${drop}, 'x:niacinamide', 'Niacinamide', '')`);
    const pairs = await possibleDuplicates(db, "supplier");
    expect(pairs.some((p) => [p.a.id, p.b.id].sort().join() === [keep, drop].sort().join())).toBe(
      true,
    );

    await mergeSuppliers(db, keep, drop, "test");
    const [row] = await db.query(sql`SELECT * FROM suppliers WHERE id = ${keep}`);
    expect(row!.gstin).toBe("24AAACC1206D1ZM");
    expect(row!.website).toBe("mergelabs.com");
    expect(row!.email).toBe("a@mergelabs.com");
    expect((await db.query(sql`SELECT id FROM suppliers WHERE id = ${drop}`)).length).toBe(0);
    const ingredients = await db.query(
      sql`SELECT ingredient_key FROM supplier_ingredients WHERE supplier_id = ${keep} ORDER BY 1`,
    );
    expect(ingredients.map((r) => r.ingredient_key)).toEqual(["x:glycerin", "x:niacinamide"]);
    const contacts = await listContacts(db, { kind: "supplier", id: keep });
    expect(contacts.map((c) => c.email).sort()).toEqual(["a@mergelabs.com", "b@mergelabs.com"]);
    expect(contacts.filter((c) => c.isPrimary).map((c) => c.email)).toEqual(["a@mergelabs.com"]);
  });
});

describe("customer contacts", () => {
  it("keeps each enquiry with the person who sent it, and merges duplicates", async () => {
    const id = await createCustomer(
      db,
      customer({
        name: "Buyer One",
        organisation: "Example Cosmetics",
        email: "one@examplecos.com",
      }),
      "test",
    );
    await addContact(
      db,
      { kind: "customer", id },
      { name: "Buyer Two", designation: "Purchase", email: "two@examplecos.com", phone: "" },
      "test",
    );
    // A colleague's email finds the same customer.
    expect((await findCustomer(db, "buyer", { email: "TWO@examplecos.com" }))?.id).toBe(id);

    const [enquiry] = await db.query(sql`
      INSERT INTO enquiries (reference, submission_id, kind, family, contact)
      VALUES ('EI-ENQ-2026-19001', 'contacts-test-1', 'product', 'ingredients',
        ${JSON.stringify({ name: "Buyer Two", email: "two@examplecos.com" })}::jsonb)
      RETURNING id`);
    await linkEnquiryCustomers(
      db,
      String(enquiry!.id),
      { name: "Buyer Two", email: "two@examplecos.com" },
      undefined,
      "test",
    );
    const [linked] = await db.query(sql`
      SELECT e.customer_id, c.email FROM enquiries e JOIN contacts c ON c.id = e.customer_contact_id
      WHERE e.id = ${enquiry!.id}`);
    expect(String(linked!.customer_id)).toBe(id);
    expect(linked!.email).toBe("two@examplecos.com");

    // A second record of the same company, with its own enquiry person.
    const dup = await createCustomer(
      db,
      customer({
        name: "Buyer Three",
        organisation: "Example Cosmetics Pvt Ltd",
        email: "three@examplecos.com",
        city: "Surat",
      }),
      "test",
    );
    expect(
      (await findCompanyMatches(db, "customer", { emails: ["new@examplecos.com"] }))[0]?.strong,
    ).toBe(true);
    await mergeCustomers(db, id, dup, "test");
    const [row] = await db.query(sql`SELECT * FROM customers WHERE id = ${id}`);
    expect(row!.city).toBe("Surat");
    expect(row!.email).toBe("one@examplecos.com");
    const contacts = await listContacts(db, { kind: "customer", id });
    expect(contacts.map((c) => c.email).sort()).toEqual([
      "one@examplecos.com",
      "three@examplecos.com",
      "two@examplecos.com",
    ]);
    const [still] = await db.query(sql`
      SELECT c.email FROM enquiries e JOIN contacts c ON c.id = e.customer_contact_id WHERE e.id = ${enquiry!.id}`);
    expect(still!.email).toBe("two@examplecos.com");
  });
});

describe("adding to a company already here", () => {
  it("asks first, then fills blanks only and adds the person", async () => {
    const id = await createSupplier(
      db,
      supplier({ name: "Fill Co", email: "boss@fillco.in", website: "", gstin: "", city: "" }),
      "test",
    );
    const form = new FormData();
    const probe = supplierProbe({ name: "Fill Company", email: "buyer@fillco.in", phone: "" });
    const asked = await matchStep(db, "supplier", form, probe);
    expect("ask" in asked && asked.ask[0]?.id).toBe(id);
    form.set("matchDecision", id);
    expect(await matchStep(db, "supplier", form, probe)).toEqual({ into: id });
    form.set("matchDecision", "new");
    expect(await matchStep(db, "supplier", form, probe)).toEqual({});

    await fillSupplierFrom(
      db,
      id,
      {
        contactName: "New Person",
        email: "Buyer@fillco.in",
        phone: "",
        city: "Surat",
        website: "fillco.in",
      },
      "test",
    );
    const [row] = await db.query(sql`SELECT * FROM suppliers WHERE id = ${id}`);
    expect(row).toMatchObject({ email: "boss@fillco.in", city: "Surat", website: "fillco.in" });
    const contacts = await listContacts(db, { kind: "supplier", id });
    expect(contacts.map((c) => [c.email, c.isPrimary])).toEqual([
      ["boss@fillco.in", true],
      ["buyer@fillco.in", false],
    ]);
  });

  it("spots the same or a nearly identical ingredient", async () => {
    const id = await createSupplier(
      db,
      supplier({ name: "Ingredient Co", email: "x@ingco.in" }),
      "test",
    );
    const terms = { grade: "IP", currency: "INR", priceUnit: "kg", notes: "" };
    await addSupplierIngredient(
      db,
      id,
      { key: "x:niacinamide", name: "Niacinamide" },
      terms,
      "test",
    );
    const same = await similarSupplierIngredients(
      db,
      id,
      { key: "x:niacinamide", name: "Niacinamide" },
      "ip",
    );
    expect(same).toMatchObject([{ name: "Niacinamide", same: true }]);
    const near = await similarSupplierIngredients(
      db,
      id,
      { key: "x:niacinamide (vitamin b3)", name: "Niacinamide (Vitamin B3)" },
      "",
    );
    expect(near).toMatchObject([{ name: "Niacinamide", same: false }]);
    expect(
      await similarSupplierIngredients(db, id, { key: "x:glycerin", name: "Glycerin" }, ""),
    ).toEqual([]);
  });

  it("sends an enquiry's price request to the chosen contact plus those always copied", async () => {
    const id = await createSupplier(
      db,
      supplier({ name: "Send Co", email: "main@sendco.in", extraEmails: "cc@sendco.in" }),
      "test",
    );
    const other = await addContact(
      db,
      { kind: "supplier", id },
      { name: "Other", designation: "", email: "other@sendco.in", phone: "" },
      "test",
    );
    const [enquiry] = await db.query(sql`
      INSERT INTO enquiries (reference, submission_id, kind, family, contact)
      VALUES ('EI-ENQ-2026-19002', 'contacts-test-2', 'product', 'ingredients', '{}'::jsonb) RETURNING id`);
    const enquiryId = String(enquiry!.id);
    await db.query(sql`
      INSERT INTO enquiry_suppliers (enquiry_id, supplier_id, emails) VALUES (${enquiryId}, ${id}, '{main@sendco.in,cc@sendco.in}')`);
    expect(await setEnquirySupplierContact(db, enquiryId, id, other)).toBe(true);
    let [row] = await db.query(
      sql`SELECT * FROM enquiry_suppliers WHERE enquiry_id = ${enquiryId}`,
    );
    expect(row!.emails).toEqual(["other@sendco.in", "cc@sendco.in"]);
    await setEnquirySupplierContact(db, enquiryId, id, undefined);
    [row] = await db.query(sql`SELECT * FROM enquiry_suppliers WHERE enquiry_id = ${enquiryId}`);
    expect(row!.emails).toEqual(["main@sendco.in", "cc@sendco.in"]);
    expect(row!.contact_id).toBeNull();
  });
});
