"use client";

import { pluralize } from "@/lib/utils";
import { useEnquiryList } from "./use-enquiry-list";

/** Number of ingredients in the enquiry list, shown on the header's enquiry button. */
export function EnquiryCount() {
  const count = useEnquiryList().length;
  if (count === 0) return null;
  return (
    <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-light px-1.5 text-xs font-bold text-primary tabular-nums">
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">, {pluralize(count, "ingredient")} in your enquiry list</span>
    </span>
  );
}
