import type { EnquiryKindId } from "@/config/enquiries";

/** The product page's enquiry forms, in tab order, with stable anchors for in-page links. */
export const productEnquiryTabs: { kind: EnquiryKindId; label: string; anchor: string }[] = [
  { kind: "rfq", label: "Quotation", anchor: "enquire-quotation" },
  { kind: "sample", label: "Samples", anchor: "enquire-samples" },
  { kind: "documentation", label: "Documents", anchor: "enquire-documents" },
];

/**
 * Link target that scrolls to the enquiry panel and opens the given form, e.g.
 * `#enquire-documents`. Works without JavaScript as a plain anchor to the tab.
 */
export function enquiryTabHref(kind: string): string {
  const tab = productEnquiryTabs.find((t) => t.kind === kind) ?? productEnquiryTabs[0]!;
  return `#${tab.anchor}`;
}
