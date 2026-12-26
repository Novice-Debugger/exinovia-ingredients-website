/**
 * Fixed lists the CRM uses: stages, buyer and supplier steps, sources, lost reasons. Labels are what
 * the team sees; ids are stored in the database.
 */

/**
 * Enquiry stages in order. Potential New comes before these: an email that reads like an enquiry
 * has no code and no stage until it is registered. Each enquiry moves on by itself (code generated,
 * first RFQ sent, first supplier price in, quote emailed) or by hand from the enquiry page.
 */
export const stages = [
  { id: "registered", label: "New Registered", hint: "code generated · no RFQ sent yet" },
  { id: "sourcing", label: "Sourcing", hint: "RFQs out · waiting on suppliers" },
  { id: "quotes_in", label: "Quotes Received", hint: "supplier prices in · build the quote" },
  { id: "quoted", label: "Quoted to Buyer", hint: "waiting on the buyer" },
  { id: "won", label: "Won", hint: "ordered" },
  { id: "lost", label: "Lost", hint: "closed" },
] as const;
export type Stage = (typeof stages)[number]["id"];
export const openStages: readonly Stage[] = ["registered", "sourcing", "quotes_in", "quoted"];
export const isStage = (value: unknown): value is Stage => stages.some((s) => s.id === value);
export const stageLabel = (id: string) => stages.find((s) => s.id === id)?.label ?? id;

export const buyerSteps = [
  { id: "acknowledged", label: "Acknowledged" },
  { id: "requirement_confirmed", label: "Requirement confirmed" },
  { id: "quote_sent", label: "Quote sent" },
  { id: "negotiating", label: "Negotiating" },
  { id: "po_received", label: "PO received" },
] as const;
export type BuyerStep = (typeof buyerSteps)[number]["id"];
export const isBuyerStep = (value: unknown): value is BuyerStep =>
  buyerSteps.some((s) => s.id === value);

/** Supplier steps, worked out from the supplier's row and its quotes (never stored as such). */
export const supplierSteps = [
  { id: "matched", label: "Matched" },
  { id: "asked", label: "Request sent" },
  { id: "quoted", label: "Quote received" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "selected", label: "Selected" },
] as const;

export const sources = [
  { id: "website", label: "Website" },
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "other", label: "Other" },
] as const;
export type Source = (typeof sources)[number]["id"];
export const isSource = (value: unknown): value is Source => sources.some((s) => s.id === value);
export const sourceLabel = (id: string) => sources.find((s) => s.id === id)?.label ?? id;

export const enquiryTypes = [
  { id: "fresh", label: "Fresh enquiry", hint: "Came to us directly from the customer" },
  { id: "reference", label: "Reference enquiry", hint: "Passed on to us by another business" },
] as const;
export type EnquiryType = (typeof enquiryTypes)[number]["id"];

export const lostReasons = [
  "Price",
  "Not available",
  "No response",
  "Bought elsewhere",
  "Not feasible",
  "Lead time",
  "Other",
] as const;

/** A supplier on an enquiry. "removed" rows are kept so matching does not bring them back. */
export const enquirySupplierStatuses = [
  "matched",
  "sending",
  "asked",
  "failed",
  "replied",
  "no_reply",
  "removed",
] as const;
export type EnquirySupplierStatus = (typeof enquirySupplierStatuses)[number];

/** One supplier × one product. */
export const quoteStatuses = [
  { id: "matched", label: "Matched" },
  { id: "asked", label: "Asked · waiting" },
  { id: "quoted", label: "Quoted" },
  { id: "not_available", label: "Not available" },
  { id: "no_reply", label: "No reply" },
] as const;
export type QuoteStatus = (typeof quoteStatuses)[number]["id"];

export const matchTypes = [
  { id: "cas", label: "Exact · CAS" },
  { id: "exact", label: "Exact · name" },
  { id: "name", label: "Name match" },
  { id: "category", label: "Same category" },
  { id: "manual", label: "Added by hand" },
] as const;
export type MatchType = (typeof matchTypes)[number]["id"];
export const matchLabel = (id: string) => matchTypes.find((m) => m.id === id)?.label ?? id;

export const quantityUnits = ["kg", "g", "MT", "L", "mL", "units"] as const;
