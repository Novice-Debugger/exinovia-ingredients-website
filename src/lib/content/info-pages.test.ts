import { describe, expect, it } from "vitest";
import { formatLongDate, parseInlineLinks } from "./info-pages";

describe("formatLongDate", () => {
  it("writes the date in British style", () => {
    expect(formatLongDate("2026-12-20")).toBe("20 December 2026");
  });
});

describe("parseInlineLinks", () => {
  it("returns plain text unchanged", () => {
    expect(parseInlineLinks("No links here.")).toEqual([{ text: "No links here." }]);
  });

  it("splits out links written as [label](/path)", () => {
    expect(parseInlineLinks("See our [privacy policy](/privacy) for details.")).toEqual([
      { text: "See our " },
      { text: "privacy policy", href: "/privacy" },
      { text: " for details." },
    ]);
  });
});
