import { describe, expect, it } from "vitest";
import { formatReference, referenceYear } from "./reference";
import { formatQuantity, validateQuantity } from "./units";

describe("quantities", () => {
  it("enforces positive quantities and the per-unit minimum", () => {
    expect(validateQuantity(10, "g")).toBeNull();
    expect(validateQuantity(9, "g")).toBe("Minimum is 10 g");
    expect(validateQuantity(0, "kg")).toBe("Enter a positive quantity");
    expect(validateQuantity(1, "tonne")).toBe("Choose a unit");
    expect(validateQuantity(10_000_000, "kg")).toMatch(/too large/);
  });

  it("formats with unit labels", () => {
    expect(formatQuantity(500, "g")).toBe("500 g");
    expect(formatQuantity(1.5, "l")).toBe("1.5 L");
  });
});

describe("references", () => {
  it("uses the year in India and zero-padded sequences", () => {
    expect(referenceYear(new Date("2026-12-31T20:00:00Z"), "Asia/Kolkata")).toBe("2027");
    expect(formatReference("EI-ENQ", "2026", 1)).toBe("EI-ENQ-2026-10001");
    expect(formatReference("EI-ENQ", "2026", 42)).toBe("EI-ENQ-2026-10042");
    expect(formatReference("EI-ENQ", "2026", 9999)).toBe("EI-ENQ-2026-19999");
  });
});
