"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { enquiryLink } from "@/config/navigation";
import { useEnquiryList } from "./use-enquiry-list";

/**
 * Floating bar on catalogue and ingredient pages once something is in the enquiry list. The
 * WhatsApp button and the footer make room for it (`with-enquiry-bar` in globals.css).
 */
export function EnquiryBar() {
  const count = useEnquiryList().length;
  return (
    <div role="status">
      {count > 0 && (
        <div
          data-enquiry-bar
          className="fixed inset-x-3 bottom-4 z-30 flex animate-fade-in items-center justify-between gap-3 rounded-2xl bg-primary p-2 pl-4 text-white shadow-[0_24px_48px_-18px_rgb(12_30_60/0.6)] sm:inset-x-auto sm:left-1/2 sm:w-max sm:-translate-x-1/2 sm:gap-[18px] sm:rounded-full sm:p-2.5 sm:pl-[22px]"
        >
          <span className="inline-flex items-center gap-2.5 text-sm font-semibold whitespace-nowrap sm:text-[15px]">
            <span className="inline-flex h-[26px] min-w-[26px] items-center justify-center rounded-full bg-cyan-light px-1.5 text-[13px] font-bold text-primary tabular-nums">
              {count}
            </span>
            <span className="sm:hidden">in enquiry list</span>
            <span className="max-sm:hidden">
              {count === 1 ? "ingredient" : "ingredients"} in your enquiry list
            </span>
          </span>
          <Link
            href={enquiryLink.href}
            className="inline-flex h-[42px] items-center gap-2 rounded-[11px] bg-canvas px-4 text-sm font-bold whitespace-nowrap text-primary transition-colors hover:bg-ice sm:h-11 sm:rounded-full sm:px-5"
          >
            <span className="sm:hidden">Review</span>
            <span className="max-sm:hidden">Review &amp; send</span>
            <Icon name="arrow-right" strokeWidth={2} className="size-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
