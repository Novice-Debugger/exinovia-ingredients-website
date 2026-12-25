import type { EnquiryStatus } from "@/config/enquiries";
import { formatReference, referenceYear } from "../reference";
import type { EnquiryDetail, EnquiryEvent, EnquiryRecord } from "../types";
import { enquiryReferencePrefix, quantityTimeZone } from "./constants";
import type { EnquiryStore } from "./types";

function withoutEvents(detail: EnquiryDetail): EnquiryRecord {
  const record: Partial<EnquiryDetail> = { ...detail };
  delete record.events;
  return record as EnquiryRecord;
}

/**
 * In-memory store for development and tests. Data is lost when the process restarts, so it is
 * refused in production unless explicitly allowed (see `getEnquiryStore`).
 */
export function createMemoryStore(): EnquiryStore {
  const records = new Map<string, EnquiryDetail>();
  const bySubmission = new Map<string, string>();
  let sequence = 0;

  const matches = (record: EnquiryRecord, query: string) => {
    const q = query.toLowerCase();
    return [
      record.reference,
      record.contact.name,
      record.contact.organisation,
      record.contact.email,
      record.contact.phone,
    ]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(q));
  };

  const event = (record: EnquiryDetail, data: Omit<EnquiryEvent, "createdAt">) => {
    record.events.push({ ...data, createdAt: new Date() });
    record.updatedAt = new Date();
  };

  return {
    backend: "memory",
    async register(enquiry, now) {
      const existing = bySubmission.get(enquiry.submissionId);
      if (existing) return { reference: existing, created: false };
      sequence += 1;
      const reference = formatReference(
        enquiryReferencePrefix,
        referenceYear(now, quantityTimeZone),
        sequence,
      );
      records.set(reference, {
        ...structuredClone(enquiry),
        reference,
        status: "registered",
        teamNotification: "pending",
        customerAcknowledgement: "pending",
        createdAt: now,
        updatedAt: now,
        events: [],
      });
      bySubmission.set(enquiry.submissionId, reference);
      return { reference, created: true };
    },
    async recordDelivery(reference, channel, status, detail) {
      const record = records.get(reference);
      if (!record) return;
      if (channel === "team") record.teamNotification = status;
      else record.customerAcknowledgement = status;
      event(record, {
        type: "delivery",
        note: `${channel === "team" ? "Team notification" : "Customer acknowledgement"}: ${status}${detail ? ` (${detail})` : ""}`,
      });
    },
    async countRecentSubmissions(ipHash, since) {
      return [...records.values()].filter((r) => r.ipHash === ipHash && r.createdAt >= since)
        .length;
    },
    async list({ status, kind, query, delivery, limit = 200 }) {
      return [...records.values()]
        .filter(
          (r) =>
            (!status || r.status === status) &&
            (!kind || r.kind === kind) &&
            (!query || matches(r, query)) &&
            (delivery !== "failed" || deliveryFailed(r)),
        )
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit)
        .map(withoutEvents);
    },
    async get(reference) {
      const record = records.get(reference);
      return record ? structuredClone(record) : undefined;
    },
    async updateStatus(reference, status: EnquiryStatus, note, actor) {
      const record = records.get(reference);
      if (!record) return false;
      event(record, {
        type: "status_change",
        fromStatus: record.status,
        toStatus: status,
        note,
        actor,
      });
      record.status = status;
      return true;
    },
    async addNote(reference, note, actor) {
      const record = records.get(reference);
      if (!record) return false;
      event(record, { type: "note", note, actor });
      return true;
    },
  };
}

const deliveryFailed = (record: EnquiryRecord) =>
  record.teamNotification === "failed" || record.customerAcknowledgement === "failed";
