"use client";

import { useEffect, useId, useState } from "react";
import type { EnquiryKindId } from "@/config/enquiries";
import type { ProductSummary } from "@/lib/catalog/view-models";
import { cn } from "@/lib/utils";
import { EnquiryForm } from "./enquiry-form";
import { productEnquiryTabs } from "./product-tabs";

const tabs = productEnquiryTabs;

/**
 * Product-page enquiry actions (Blueprint RF01, RF04, RF05). All three forms stay mounted so
 * switching tabs keeps what the customer has typed.
 */
export function ProductEnquiryPanel({ product }: { product: ProductSummary }) {
  const [active, setActive] = useState<EnquiryKindId>("rfq");
  const id = useId().replace(/:/g, "");

  // Follow `#enquire-…` links from elsewhere on the page (and on arrival from another page).
  useEffect(() => {
    const followHash = () => {
      const tab = tabs.find((t) => `#${t.anchor}` === window.location.hash);
      if (tab) setActive(tab.kind);
    };
    const frame = requestAnimationFrame(followHash);
    window.addEventListener("hashchange", followHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", followHash);
    };
  }, []);

  const select = (tab: (typeof tabs)[number]) => {
    setActive(tab.kind);
    // Keep the address in step so a later link to another tab fires `hashchange`.
    window.history.replaceState(window.history.state, "", `#${tab.anchor}`);
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label="Enquiry type"
        className="grid grid-cols-2 gap-1 rounded-lg bg-surface-strong p-1"
      >
        {tabs.map((tab) => (
          <button
            key={tab.kind}
            type="button"
            role="tab"
            id={tab.anchor}
            aria-selected={active === tab.kind}
            aria-controls={`${id}-panel-${tab.kind}`}
            onClick={() => select(tab)}
            className={cn(
              "scroll-mt-32 rounded-md px-2 py-2 text-sm font-semibold transition-colors",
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
          aria-labelledby={tab.anchor}
          hidden={active !== tab.kind}
          className="mt-5"
        >
          <EnquiryForm kind={tab.kind} product={product} />
        </div>
      ))}
    </div>
  );
}
