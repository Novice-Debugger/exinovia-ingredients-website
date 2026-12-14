import { describe, expect, it } from "vitest";
import { enquiryKinds } from "@/config/enquiries";
import { issuesToFieldErrors } from "@/lib/forms/fields";
import { buildEnquirySchema } from "./schema";

const id = "0b6f3f7e-5a52-4c5e-9d5e-2f0a1b2c3d4e";
const errorsOf = (kind: keyof typeof enquiryKinds, input: unknown, hasProduct = false) => {
  const result = buildEnquirySchema(enquiryKinds[kind], { hasProduct }).safeParse(input);
  return result.success ? {} : issuesToFieldErrors(result.error.issues);
};

describe("enquiry schema", () => {
  it("requires a name and either an email or a phone number", () => {
    expect(
      errorsOf("contact", {
        submissionId: id,
        contact: { name: "Ravi" },
        fields: { message: "Hi" },
      }),
    ).toEqual({
      "contact.email": "Enter an email address or a phone number so that we can respond.",
    });
    expect(
      errorsOf("contact", {
        submissionId: id,
        contact: { name: "Ravi", phone: "+91 98765 43210" },
        fields: { message: "Hi" },
      }),
    ).toEqual({});
  });

  it("accepts an RFQ without quantity, but validates quantity when given", () => {
    const base = {
      submissionId: id,
      contact: { name: "A", email: "a@b.co" },
      fields: {},
      product: { slug: "x" },
    };
    expect(errorsOf("rfq", { ...base, lines: [{ productSlug: "x" }] }, true)).toEqual({});
    expect(
      errorsOf("rfq", { ...base, lines: [{ productSlug: "x", quantity: 5, unit: "g" }] }, true),
    ).toEqual({
      "lines.0.quantity": "Minimum is 10 g",
    });
    expect(errorsOf("rfq", { ...base, lines: [] }, true)).toMatchObject({
      lines: expect.any(String),
    });
  });

  it("reports contact and field problems together in one pass", () => {
    expect(errorsOf("sourcing", { submissionId: id, contact: { name: "X" }, fields: {} })).toEqual({
      "contact.email": "Enter an email address or a phone number so that we can respond.",
      "fields.ingredients": "Enter the ingredient(s) you require",
    });
  });

  it("needs at least one row or a pasted list for multiple requirements", () => {
    const base = { submissionId: id, contact: { name: "A", email: "a@b.co" }, fields: {} };
    expect(errorsOf("requirements", { ...base, lines: [] })).toEqual({
      lines: "Add at least one ingredient or paste your list",
    });
    expect(errorsOf("requirements", { ...base, lines: [], pasted: "Niacinamide 2 kg" })).toEqual(
      {},
    );
    expect(errorsOf("requirements", { ...base, lines: [{ name: "Bakuchiol" }] })).toEqual({});
  });

  it("drops fields replaced by a product context", () => {
    const base = { submissionId: id, contact: { name: "A", email: "a@b.co" } };
    expect(
      errorsOf("documentation", { ...base, fields: { documents: "Safety data sheet (SDS)" } }),
    ).toEqual({
      "fields.ingredients": "Enter the ingredient(s) you require",
    });
    expect(
      errorsOf(
        "documentation",
        { ...base, product: { slug: "x" }, fields: { documents: "Safety data sheet (SDS)" } },
        true,
      ),
    ).toEqual({});
  });

  it("validates checkbox values against the configured options", () => {
    const base = {
      submissionId: id,
      contact: { name: "A", email: "a@b.co" },
      product: { slug: "x" },
    };
    expect(errorsOf("documentation", { ...base, fields: { documents: "Recipe" } }, true)).toEqual({
      "fields.documents": "Choose from the listed options",
    });
  });
});
