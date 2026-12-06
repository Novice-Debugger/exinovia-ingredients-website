import { describe, expect, it } from "vitest";
import { interpolate, roundDownForDisplay } from "./interpolate";

describe("interpolate", () => {
  it("fills known tokens and leaves unknown ones visible", () => {
    expect(interpolate("{a} and {b}", { a: 1 })).toBe("1 and {b}");
  });
});

describe("roundDownForDisplay", () => {
  it("keeps 'N+' claims true", () => {
    expect(roundDownForDisplay(12)).toBe(12);
    expect(roundDownForDisplay(123)).toBe(120);
    expect(roundDownForDisplay(529)).toBe(500);
  });
});
