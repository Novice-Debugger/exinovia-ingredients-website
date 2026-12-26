import { sql, type Db } from "@/lib/admin/db";
import { allClaudeFieldIds, claudeModels, type ClaudeField, type ClaudeModel } from "./claude";

/**
 * CRM settings the team can change. Stored per key in crm_settings; defaults fill the gaps. Numbers
 * have a range, switches are true/false, texts have a length limit. Anything else is ignored.
 */

export interface CompanyDetails {
  name: string;
  address: string;
  gstin: string;
  phone: string;
  email: string;
  website: string;
  bankDetails: string;
}

export interface CrmSettings {
  /** Supplier follow-up: calendar days after the RFQ is sent. */
  supplierFollowUpDays: number;
  /** Buyer follow-up: calendar days after the quote is sent. */
  buyerFollowUpDays: number;
  /** After this many follow-ups without a reply, a supplier is marked "No reply". */
  noReplyAfter: number;
  /** "Recent price available?" looks back this many days. */
  recentPriceDays: number;
  /** Quotations are valid for this many days unless changed. */
  quoteValidDays: number;
  /** GST on new quotation lines, in per cent. */
  defaultGstPct: number;
  /** Margin suggested on new quotation lines, in per cent. */
  defaultMarginPct: number;

  /** A reply from that supplier or buyer, on that enquiry, clears its follow-up. */
  clearFollowUpOnReply: boolean;
  /** Off: a follow-up is a task. On: the CRM emails a polite reminder to the supplier. */
  autoReminder: boolean;
  /** Emails with an enquiry reference in the subject are attached to it. */
  linkByReference: boolean;
  /** New emails that look like enquiries are read and listed under Potential enquiries. */
  draftEnquiries: boolean;
  /** Prices, lead times and MOQs are read from supplier replies, for the team to confirm. */
  readPrices: boolean;
  /** Unknown senders with a product list are offered as new suppliers. */
  suggestSuppliers: boolean;
  /** The register panel starts with "Send acknowledgement" ticked. */
  ackOnRegister: boolean;
  /** The register panel starts with "Thank the business" ticked for reference enquiries. */
  thankReferrerDefault: boolean;
  /** Website enquiries never get a second acknowledgement (the form sends its own). */
  skipWebsiteAck: boolean;

  /** Claude capture: every new email in the scanned mailboxes is read on arrival. */
  claudeOnArrival: boolean;
  /** Claude capture: PDF, Excel and Word attachments are read too. */
  claudeAttachments: boolean;
  /** Claude capture: a person accepts each one (always on). */
  claudeAskFirst: boolean;
  claudeModel: ClaudeModel;
  /** The fields Claude fills. */
  claudeFields: ClaudeField[];

  ackTemplate: string;
  reminderTemplate: string;
  quoteEmailTemplate: string;
  thankYouTemplate: string;
  quoteTerms: string;
  company: CompanyDetails;
}

export const defaultCompany: CompanyDetails = {
  name: "Exinovia Ingredients",
  address: "",
  gstin: "",
  phone: "",
  email: "contact@exinovia.com",
  website: "exinovia.com",
  bankDetails: "",
};

export const defaultSettings: CrmSettings = {
  supplierFollowUpDays: 2,
  buyerFollowUpDays: 3,
  noReplyAfter: 2,
  recentPriceDays: 60,
  quoteValidDays: 7,
  defaultGstPct: 18,
  defaultMarginPct: 15,

  clearFollowUpOnReply: true,
  autoReminder: false,
  linkByReference: true,
  draftEnquiries: true,
  readPrices: true,
  suggestSuppliers: true,
  ackOnRegister: true,
  thankReferrerDefault: true,
  skipWebsiteAck: true,
  claudeOnArrival: true,
  claudeAttachments: true,
  claudeAskFirst: true,
  claudeModel: "claude-sonnet-5-6",
  claudeFields: allClaudeFieldIds,

  ackTemplate:
    "Dear {name},\n\nThank you for your enquiry. Your reference is {reference}. We will share the price with COA shortly.\n\nRegards,\n{sender}\nExinovia Ingredients",
  reminderTemplate:
    "Dear {supplier},\n\nA gentle reminder about our request {reference} for {products}. Could you share your best price, lead time and MOQ?\n\nRegards,\n{sender}\nExinovia Ingredients",
  quoteEmailTemplate:
    "Dear {name},\n\nPlease find attached our quotation {quotation} for your enquiry {reference}. It is valid until {validUntil}.\n\nDo let us know if you have any questions.\n\nRegards,\n{sender}\nExinovia Ingredients",
  thankYouTemplate:
    "Dear {name},\n\nThank you for referring {customer} to us ({reference}). We are pleased to let you know that the order has been confirmed.\n\nWe appreciate your trust.\n\nRegards,\n{sender}\nExinovia Ingredients",
  quoteTerms:
    "Prices are per unit, ex-works, before GST unless stated.\nPayment: 100% advance unless agreed otherwise.\nDispatch after receipt of the purchase order and payment.\nCOA shared with every dispatch.",
  company: defaultCompany,
};

export type NumberSetting =
  | "supplierFollowUpDays"
  | "buyerFollowUpDays"
  | "noReplyAfter"
  | "recentPriceDays"
  | "quoteValidDays"
  | "defaultGstPct"
  | "defaultMarginPct";

export type FlagSetting =
  | "clearFollowUpOnReply"
  | "autoReminder"
  | "linkByReference"
  | "draftEnquiries"
  | "readPrices"
  | "suggestSuppliers"
  | "ackOnRegister"
  | "thankReferrerDefault"
  | "skipWebsiteAck"
  | "claudeOnArrival"
  | "claudeAttachments"
  | "claudeAskFirst";

export type TextSetting =
  "ackTemplate" | "reminderTemplate" | "quoteEmailTemplate" | "thankYouTemplate" | "quoteTerms";

const limits: Record<NumberSetting, [number, number]> = {
  supplierFollowUpDays: [1, 30],
  buyerFollowUpDays: [1, 30],
  noReplyAfter: [1, 5],
  recentPriceDays: [7, 365],
  quoteValidDays: [1, 90],
  defaultGstPct: [0, 28],
  defaultMarginPct: [0, 200],
};

export const flagSettings: FlagSetting[] = [
  "clearFollowUpOnReply",
  "autoReminder",
  "linkByReference",
  "draftEnquiries",
  "readPrices",
  "suggestSuppliers",
  "ackOnRegister",
  "thankReferrerDefault",
  "skipWebsiteAck",
  "claudeOnArrival",
  "claudeAttachments",
  "claudeAskFirst",
];

export const textSettings: TextSetting[] = [
  "ackTemplate",
  "reminderTemplate",
  "quoteEmailTemplate",
  "thankYouTemplate",
  "quoteTerms",
];

const TEXT_MAX = 3000;
const companyKeys = Object.keys(defaultCompany) as (keyof CompanyDetails)[];

function validValue(key: string, value: unknown): boolean {
  if (key in limits) {
    const [min, max] = limits[key as NumberSetting];
    return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
  }
  if ((flagSettings as string[]).includes(key)) return typeof value === "boolean";
  if ((textSettings as string[]).includes(key))
    return typeof value === "string" && value.length <= TEXT_MAX;
  if (key === "claudeModel") return claudeModels.some((m) => m.id === value);
  if (key === "claudeFields")
    return (
      Array.isArray(value) &&
      value.every((v) => (allClaudeFieldIds as string[]).includes(v as string))
    );
  if (key === "company")
    return (
      typeof value === "object" &&
      value !== null &&
      Object.entries(value).every(
        ([k, v]) => companyKeys.includes(k as keyof CompanyDetails) && typeof v === "string",
      )
    );
  return false;
}

export async function getSettings(db: Db): Promise<CrmSettings> {
  const rows = await db.query<{ key: string; value: unknown }>(
    sql`SELECT key, value FROM crm_settings`,
  );
  const settings: CrmSettings = { ...defaultSettings, company: { ...defaultCompany } };
  for (const row of rows) {
    const value =
      typeof row.value === "string" && (row.key === "company" || row.key === "claudeFields")
        ? JSON.parse(row.value)
        : row.value;
    if (!validValue(row.key, value)) continue;
    if (row.key === "company") settings.company = { ...defaultCompany, ...(value as object) };
    else (settings as unknown as Record<string, unknown>)[row.key] = value;
  }
  return settings;
}

/** Saves the valid changes; anything out of range or of the wrong type is skipped. */
export async function saveSettings(db: Db, changes: Partial<CrmSettings>, actor: string) {
  const entries = Object.entries(changes).filter(([key, value]) => validValue(key, value));
  if (entries.length === 0) return;
  await db.batch(
    entries.map(
      ([key, value]) => sql`
        INSERT INTO crm_settings (key, value, updated_by) VALUES (${key}, ${JSON.stringify(value)}::jsonb, ${actor})
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`,
    ),
  );
}

export const settingLimits = limits;

/** Fills {placeholders} in an email template; unknown placeholders are left as they are. */
export function fillTemplate(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}
