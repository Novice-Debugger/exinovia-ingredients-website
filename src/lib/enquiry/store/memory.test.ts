import { describe, expect, it } from "vitest";
import type { NewEnquiry } from "../types";
import { createMemoryStore } from "./memory";

const enquiry = (submissionId: string, overrides: Partial<NewEnquiry> = {}): NewEnquiry => ({
  submissionId,
  kind: "rfq",
  family: "RF01",
  contact: { name: "Asha Patel", email: "asha@example.com" },
  fields: {},
  lines: [],
  ipHash: "ip-1",
  ...overrides,
});
const now = new Date("2026-12-14T06:00:00Z");

describe("memory enquiry store", () => {
  it("allocates sequential references and is idempotent per submission", async () => {
    const store = createMemoryStore();
    expect(await store.register(enquiry("a"), now)).toEqual({
      reference: "EI-ENQ-2026-10001",
      created: true,
    });
    expect(await store.register(enquiry("b"), now)).toEqual({
      reference: "EI-ENQ-2026-10002",
      created: true,
    });
    expect(await store.register(enquiry("a"), now)).toEqual({
      reference: "EI-ENQ-2026-10001",
      created: false,
    });
  });

  it("lists newest first with status, kind and text filters", async () => {
    const store = createMemoryStore();
    await store.register(
      enquiry("a", { contact: { name: "Asha", email: "asha@example.com" } }),
      new Date("2026-12-01"),
    );
    await store.register(
      enquiry("b", { kind: "sourcing", contact: { name: "Ravi", phone: "+91 98765 43210" } }),
      new Date("2026-12-02"),
    );
    expect((await store.list({})).map((r) => r.contact.name)).toEqual(["Ravi", "Asha"]);
    expect((await store.list({ kind: "sourcing" })).map((r) => r.contact.name)).toEqual(["Ravi"]);
    expect((await store.list({ query: "asha@" })).map((r) => r.contact.name)).toEqual(["Asha"]);
    expect((await store.list({ query: "10002" })).map((r) => r.contact.name)).toEqual(["Ravi"]);
  });

  it("filters enquiries whose team email or customer acknowledgement failed", async () => {
    const store = createMemoryStore();
    const ok = await store.register(enquiry("a"), now);
    const teamFailed = await store.register(enquiry("b"), now);
    const ackFailed = await store.register(enquiry("c"), now);
    await store.recordDelivery(ok.reference, "team", "sent");
    await store.recordDelivery(teamFailed.reference, "team", "failed", "SMTP timeout");
    await store.recordDelivery(ackFailed.reference, "customer", "failed", "Mailbox full");
    expect((await store.list({ delivery: "failed" })).map((r) => r.reference).sort()).toEqual([
      teamFailed.reference,
      ackFailed.reference,
    ]);
  });

  it("records status changes, notes and deliveries as history", async () => {
    const store = createMemoryStore();
    const { reference } = await store.register(enquiry("a"), now);
    await store.recordDelivery(reference, "team", "sent");
    expect(
      await store.updateStatus(reference, "under_review", "Checking supplier", "founder"),
    ).toBe(true);
    expect(await store.addNote(reference, "Called customer")).toBe(true);
    const detail = await store.get(reference);
    expect(detail).toMatchObject({ status: "under_review", teamNotification: "sent" });
    expect(detail!.events.map((e) => e.type)).toEqual(["delivery", "status_change", "note"]);
    expect(detail!.events[1]).toMatchObject({
      fromStatus: "received",
      toStatus: "under_review",
      actor: "founder",
    });
    expect(await store.updateStatus("EI-ENQ-2026-99999", "closed")).toBe(false);
  });

  it("counts recent submissions per hashed IP for rate limiting", async () => {
    const store = createMemoryStore();
    await store.register(enquiry("a"), new Date("2026-12-14T05:00:00Z"));
    await store.register(enquiry("b"), new Date("2026-12-14T05:55:00Z"));
    await store.register(enquiry("c", { ipHash: "ip-2" }), new Date("2026-12-14T05:56:00Z"));
    expect(await store.countRecentSubmissions("ip-1", new Date("2026-12-14T05:50:00Z"))).toBe(1);
  });
});
