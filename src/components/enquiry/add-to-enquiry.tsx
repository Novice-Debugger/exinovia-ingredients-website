"use client";

import { Icon } from "@/components/ui/icon";
import { enquiryListStore } from "@/lib/enquiry/list-store";
import { cn } from "@/lib/utils";
import { useEnquiryList } from "./use-enquiry-list";

/** List-row button: adds an ingredient to the enquiry list, or removes it again. */
export function AddToEnquiry({
  slug,
  name,
  pill = false,
  block = false,
}: {
  slug: string;
  name: string;
  /** Shows the wording on phones too, instead of only the icon. */
  pill?: boolean;
  /** Full-width outline button at the foot of a catalogue card. */
  block?: boolean;
}) {
  const added = useEnquiryList().some((item) => item.slug === slug);
  return (
    <button
      type="button"
      aria-pressed={added}
      aria-label={`Add ${name} to enquiry list`}
      onClick={() => (added ? enquiryListStore.remove(slug) : enquiryListStore.add({ slug, name }))}
      className={cn(
        // The invisible ::after keeps the touch target at 44 px on phones.
        "relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full whitespace-nowrap transition-colors after:absolute after:-inset-1.5 md:after:hidden",
        block
          ? "h-9 w-full border-[1.5px] text-[12.5px] font-bold md:h-10 md:text-[13.5px]"
          : pill
            ? "h-[34px] border px-3 text-[12.5px] font-bold lg:px-3.5 lg:text-[13px]"
            : "size-9 border-[1.5px] text-[13px] font-semibold md:h-8 md:w-auto md:px-3",
        added
          ? "border-accent bg-accent-soft text-accent-strong"
          : block
            ? "border-divider bg-canvas text-primary hover:border-accent hover:bg-frost"
            : "border-line-strong bg-canvas text-primary hover:border-accent hover:bg-frost",
      )}
    >
      {block && !added ? (
        // The catalogue cards' wording, as in the design.
        "+ Enquire"
      ) : (
        <>
          <Icon
            name={added ? "check" : "plus"}
            strokeWidth={2.2}
            className={pill || block ? "size-3" : "size-3.5"}
          />
          <span className={pill || block ? undefined : "max-md:hidden"}>
            {added ? "Added" : "Enquire"}
          </span>
        </>
      )}
    </button>
  );
}
