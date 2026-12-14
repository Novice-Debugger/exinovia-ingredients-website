"use client";

import { useId, useState } from "react";
import type { EnquiryKindId } from "@/config/enquiries";
import type { ProductSummary } from "@/lib/catalog/view-models";
import { cn } from "@/lib/utils";
import { EnquiryForm } from "./enquiry-form";

const tabs: { kind: EnquiryKindId; label: string }[] = [
  { kind: "rfq", label: "Quotation" },
  { kind: "sample", label: "Samples" },
  { kind: "documentation", label: "Documents" },
];

/**
 * Product-page enquiry actions (Blueprint RF01, RF04, RF05). All three forms stay mounted so
 * switching tabs keeps what the customer has typed.
 */
export function ProductEnquiryPanel({ product }: { product: ProductSummary }) {
  const [active, setActive] = useState<EnquiryKindId>("rfq");
  const id = useId().replace(/:/g, "");

  return (
    <div>
      <div
        role="tablist"
        aria-label="Enquiry type"
        className="grid grid-cols-3 gap-1 rounded-lg bg-surface-strong p-1"
      >
        {tabs.map((tab) => (
          <button
            key={tab.kind}
            type="button"
            role="tab"
            id={`${id}-tab-${tab.kind}`}
            aria-selected={active === tab.kind}
            aria-controls={`${id}-panel-${tab.kind}`}
            onClick={() => setActive(tab.kind)}
            className={cn(
              "rounded-md px-2 py-2 text-sm font-semibold transition-colors",
              active === tab.kind
                ? "bg-canvas text-primary shadow-sm"
                : "text-ink-muted hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.kind}
          role="tabpanel"
          id={`${id}-panel-${tab.kind}`}
          aria-labelledby={`${id}-tab-${tab.kind}`}
          hidden={active !== tab.kind}
          className="mt-5"
        >
          <EnquiryForm kind={tab.kind} product={product} />
        </div>
      ))}
    </div>
  );
}
