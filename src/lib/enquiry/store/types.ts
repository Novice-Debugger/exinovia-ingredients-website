import type { EnquiryStatus } from "@/config/enquiries";
import type {
  DeliveryChannel,
  DeliveryStatus,
  EnquiryDetail,
  EnquiryListFilter,
  EnquiryRecord,
  NewEnquiry,
} from "../types";

/**
 * Durable enquiry register (Website Blueprint "Master Enquiry Register"). Registration is the
 * source of truth: emails are sent afterwards and their outcome is recorded, so a failed email
 * never loses an enquiry.
 */
export interface EnquiryStore {
  readonly backend: "memory" | "postgres";
  /** Idempotent on `submissionId`: a retried submission returns the original reference. */
  register(enquiry: NewEnquiry, now: Date): Promise<{ reference: string; created: boolean }>;
  recordDelivery(
    reference: string,
    channel: DeliveryChannel,
    status: DeliveryStatus,
    detail?: string,
  ): Promise<void>;
  countRecentSubmissions(ipHash: string, since: Date): Promise<number>;
  list(filter: EnquiryListFilter): Promise<EnquiryRecord[]>;
  get(reference: string): Promise<EnquiryDetail | undefined>;
  updateStatus(
    reference: string,
    status: EnquiryStatus,
    note?: string,
    actor?: string,
  ): Promise<boolean>;
  addNote(reference: string, note: string, actor?: string): Promise<boolean>;
}

export class StoreConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StoreConfigError";
  }
}
