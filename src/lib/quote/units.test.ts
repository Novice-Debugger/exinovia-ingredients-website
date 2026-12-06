import { describe, expect, it } from "vitest";
import { createReference } from "./reference";
import { formatQuantity, validateQuantity } from "./units";

describe("validateQuantity", () => {
  it("enforces the per-unit minimum (10 g equivalent)", () => {
    expect(validateQuantity(10, "g")).toBeNull();
    expect(validateQuantity(9, "g")).toBe("Minimum is 10 g");
    expect(validateQuantity(0.01, "kg")).toBeNull();
    expect(validateQuantity(0.005, "kg")).toMatch(/Minimum/);
  });

  it("rejects unknown units, non-numbers and absurd quantities", () => {
    expect(validateQuantity(1, "tonne")).toBe("Choose a unit");
    expect(validateQuantity(Number.NaN, "kg")).toBe("Enter a quantity");
    expect(validateQuantity(0, "kg")).toBe("Enter a quantity");
    expect(validateQuantity(10_000_000, "kg")).toMatch(/too large/);
  });
});

describe("formatQuantity", () => {
  it("formats with unit labels", () => {
    expect(formatQuantity(500, "g")).toBe("500 g");
    expect(formatQuantity(1.5, "l")).toBe("1.5 L");
  });
});

describe("createReference", () => {
  it("uses the prefix, the local date and an unambiguous suffix", () => {
    // 20:00 UTC on 6 Dec is already 7 Dec in India.
    const reference = createReference(
      "EXQ",
      new Date("2026-12-06T20:00:00Z"),
      "Asia/Kolkata",
      () => 0,
    );
    expect(reference).toBe("EXQ-20261207-2222");
  });
});
