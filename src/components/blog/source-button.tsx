"use client";

import { useEnquiryList } from "@/components/enquiry/use-enquiry-list";
import { Icon } from "@/components/ui/icon";
import { enquiryListStore } from "@/lib/enquiry/list-store";
import { cn } from "@/lib/utils";

/** Large "Add to enquiry list" button in the "Source this ingredient" card. */
export function SourceButton({ slug, name }: { slug: string; name: string }) {
  const added = useEnquiryList().some((item) => item.slug === slug);
  return (
    <button
      type="button"
      aria-pressed={added}
      onClick={() => (added ? enquiryListStore.remove(slug) : enquiryListStore.add({ slug, name }))}
      className={cn(
        "mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] text-[15px] font-bold transition-colors",
        added
          ? "border-[1.5px] border-accent bg-accent-soft text-accent-strong"
          : "bg-primary text-white hover:bg-primary-hover",
      )}
    >
      <Icon name={added ? "check" : "plus"} strokeWidth={2.2} className="size-4" />
      {added ? "Added to enquiry list" : "Add to enquiry list"}
    </button>
  );
}
