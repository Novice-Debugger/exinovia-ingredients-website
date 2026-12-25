import { describe, expect, it } from "vitest";
import { enquiriesToCsv, summariseRequirement } from "./present";
import type { EnquiryRecord } from "./types";

const record = (overrides: Partial<EnquiryRecord> = {}): EnquiryRecord => ({
  reference: "EI-ENQ-2026-10001",
  submissionId: "x",
  kind: "requirements",
  family: "RF02",
  status: "registered",
  contact: { name: "Asha", email: "asha@example.com" },
  fields: {},
  lines: [
    { listed: true, productSlug: "niacinamide", name: "Niacinamide", quantity: 2, unit: "kg" },
    { listed: false, name: "Bakuchiol" },
  ],
  teamNotification: "sent",
  customerAcknowledgement: "sent",
  createdAt: new Date("2026-12-14T06:00:00Z"),
  updatedAt: new Date("2026-12-14T06:00:00Z"),
  ...overrides,
});

describe("inbox presentation", () => {
  it("summarises requirement lines", () => {
    expect(summariseRequirement(record())).toBe("Niacinamide (2 kg); Bakuchiol");
  });

  it("exports CSV with quoting and spreadsheet-formula neutralisation", () => {
    const csv = enquiriesToCsv([record({ contact: { name: '=HYPERLINK("x")', email: "a@b.co" } })]);
    const [header, row] = csv.split("\r\n");
    expect(header).toContain('"Reference"');
    expect(row).toContain(`"'=HYPERLINK(""x"")"`);
  });
});
