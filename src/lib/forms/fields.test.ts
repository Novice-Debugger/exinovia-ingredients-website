import { describe, expect, it } from "vitest";
import { buildFieldsSchema, issuesToFieldErrors, type FieldDefinition } from "./fields";

const fields: FieldDefinition[] = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "email", label: "Email", type: "email", required: true },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "kind", label: "Kind", type: "select", options: ["Brand", "Maker"] },
  {
    name: "code",
    label: "Code",
    type: "text",
    pattern: { regex: "^[A-Z]{3}$", message: "Three capitals" },
  },
];
const schema = buildFieldsSchema(fields);

describe("buildFieldsSchema", () => {
  it("accepts valid input, trims, and treats blank optional fields as absent", () => {
    const result = schema.parse({
      name: "  Asha ",
      email: "asha@example.com",
      phone: " ",
      kind: "Maker",
    });
    expect(result).toEqual({
      name: "Asha",
      email: "asha@example.com",
      phone: undefined,
      kind: "Maker",
      code: undefined,
    });
  });

  it("reports each invalid field with a readable message", () => {
    const result = schema.safeParse({
      name: "",
      email: "nope",
      phone: "abc",
      kind: "Other",
      code: "abc",
    });
    expect(result.success).toBe(false);
    const errors = issuesToFieldErrors(result.error!.issues);
    expect(errors).toEqual({
      name: "Name is required",
      email: "Enter a valid email address",
      phone: "Enter a valid phone number",
      kind: "Choose one of the options",
      code: "Three capitals",
    });
  });

  it("enforces max length", () => {
    const result = schema.safeParse({ name: "x".repeat(201), email: "a@b.co" });
    expect(issuesToFieldErrors(result.error!.issues).name).toMatch(/at most 200/);
  });
});
