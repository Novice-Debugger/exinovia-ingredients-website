import { beforeAll, describe, expect, it } from "vitest";
import { createPGliteDb, type Db } from "@/lib/admin/db";
import {
  applyCustomerImport,
  claimPendingCustomers,
  customersToCsv,
  parseCustomerRows,
  planCustomerImport,
  readSpreadsheet,
  savePendingCustomers,
} from "./customer-import";
import { createCustomer, listCustomers } from "./customers";

let db: Db;
beforeAll(async () => {
  db = await createPGliteDb();
}, 60_000);

const sheet = (text: string) => readSpreadsheet("customers.csv", new TextEncoder().encode(text));

describe("customer import and export", () => {
  it("reads common column names, checks values and merges repeats", () => {
    const parsed = parseCustomerRows(
      sheet(
        [
          "Company Name,Contact Person,E-mail ID,Mobile,City,GST No.,Remarks,Category,Something else",
          "Example Cosmetics,Purchase Team,PURCHASE@example.com,98765 43210,Surat,,Pays on time,Buyer,x",
          "Example Traders,,info@example.org,,Vadodara,24AAACC1206D1ZM,,Referral partner,",
          "Bad Row Co,,not-an-email,,,BADGST,,Wholesaler,",
          ",,,,,,,,",
          "Example Cosmetics,,purchase@example.com,,Ahmedabad,,,Buyer,",
          ",Only Notes,,,,,,,",
        ].join("\n"),
      ),
    );
    expect(parsed.columns.map((c) => c.field)).toEqual([
      "organisation",
      "name",
      "email",
      "phone",
      "city",
      "gstin",
      "notes",
      "type",
    ]);
    expect(parsed.ignoredColumns).toEqual(["Something else"]);
    expect(parsed.dataRows).toBe(5);
    expect(parsed.customers).toHaveLength(4);
    expect(parsed.customers[0]).toMatchObject({
      email: "purchase@example.com",
      city: "Ahmedabad",
      notes: "Pays on time",
    });
    expect(parsed.customers[1]).toMatchObject({
      type: "referral_partner",
      gstin: "24AAACC1206D1ZM",
    });
    expect(parsed.customers[2]).toMatchObject({ type: "buyer", email: "", gstin: "" });
    expect(parsed.problems.join(" ")).toMatch(
      /not an email.*GSTIN.*Wholesaler|Wholesaler.*not an email/s,
    );
  });

  it("adds new customers, updates existing ones with filled cells, and exports back", async () => {
    await createCustomer(
      db,
      {
        type: "buyer",
        name: "Old Contact",
        organisation: "Example Cosmetics",
        email: "purchase@example.com",
        phone: "",
        city: "Surat",
        gstin: "",
        notes: "Keep me",
      },
      "test",
    );
    const parsed = parseCustomerRows(
      sheet(
        [
          "Type,Contact name,Company,Email,Phone,City,GSTIN,Notes",
          "Buyer,New Contact,,purchase@example.com,+91 98765 43210,,,",
          "Referral partner,,Example Traders,info@example.org,,Vadodara,,",
        ].join("\n"),
      ),
    );
    const plan = await planCustomerImport(db, parsed);
    expect(plan).toMatchObject({ newCustomers: 1, updatedCustomers: 1 });
    await savePendingCustomers(db, "a".repeat(32), parsed, "test");
    const claimed = await claimPendingCustomers(db, "a".repeat(32));
    expect(await claimPendingCustomers(db, "a".repeat(32))).toBeUndefined();
    expect(await applyCustomerImport(db, claimed!, "test")).toEqual({
      added: 1,
      updated: 1,
      skipped: 0,
      contacts: 0,
    });
    const { rows } = await listCustomers(db, { limit: 100 });
    const cosmetics = rows.find((r) => r.email === "purchase@example.com")!;
    expect(cosmetics).toMatchObject({
      name: "New Contact",
      organisation: "Example Cosmetics",
      city: "Surat",
      notes: "Keep me",
      phone: "+91 98765 43210",
    });

    // The export is in the import's format: importing it back changes nothing new.
    const csv = customersToCsv(rows);
    expect(csv.split("\r\n")[0]).toContain('"Type","Contact name","Company","Email"');
    const again = await planCustomerImport(db, parseCustomerRows(sheet(csv)));
    expect(again).toMatchObject({ newCustomers: 0, updatedCustomers: 2 });
  });

  it("asks before adding a new person at a known company domain", async () => {
    const id = await createCustomer(
      db,
      {
        type: "buyer",
        name: "Lead Buyer",
        organisation: "Domain Foods",
        email: "lead@domainfoods.in",
        phone: "",
        city: "",
        gstin: "",
        notes: "",
      },
      "test",
    );
    const parsed = parseCustomerRows(
      sheet(
        [
          "Type,Contact name,Company,Email",
          "Buyer,Second Buyer,Domain Foods,second@domainfoods.in",
          "Buyer,Third Buyer,Domain Foods,third@domainfoods.in",
          "Buyer,Free Mail,,someone@gmail.com",
        ].join("\n"),
      ),
    );
    const plan = await planCustomerImport(db, parsed);
    expect(plan.sameCompany.map((m) => m?.id)).toEqual([id, id, undefined]);
    // Only the ticked person joins the company; the other becomes a customer of their own.
    const result = await applyCustomerImport(db, parsed, "test", { 0: id });
    expect(result).toMatchObject({ added: 2, contacts: 1 });
    const { rows } = await listCustomers(db, { limit: 100 });
    expect(
      rows
        .filter((r) => r.email.endsWith("domainfoods.in"))
        .map((r) => r.email)
        .sort(),
    ).toEqual(["lead@domainfoods.in", "third@domainfoods.in"]);
  });
});
