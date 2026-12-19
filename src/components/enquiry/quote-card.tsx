"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { enquiryLink } from "@/config/navigation";
import { enquiryListStore } from "@/lib/enquiry/list-store";
import { cn } from "@/lib/utils";
import { useEnquiryList } from "./use-enquiry-list";

const MAX_KG = 100_000;
const stepButton =
  "flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-frost text-lg font-bold text-primary transition-colors hover:bg-ice disabled:opacity-40";

/** Quantity and enquiry actions in the "Request a quotation" card on an ingredient page. */
export function QuoteActions({ slug, name }: { slug: string; name: string }) {
  const router = useRouter();
  // The card is on the page twice: one place for phones, one for larger screens.
  const id = useId();
  const saved = useEnquiryList().find((item) => item.slug === slug);
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? String(saved?.quantity ?? 5);
  const quantity = Math.min(MAX_KG, Math.max(1, Number(text) || 1));

  function choose(value: string) {
    setTyped(value);
    // Already in the list: keep its quantity in step.
    const kg = Number(value);
    if (saved && kg >= 1) enquiryListStore.add({ slug, name, quantity: Math.min(MAX_KG, kg) });
  }
  const add = () => enquiryListStore.add({ slug, name, quantity });

  return (
    <div>
      <label
        htmlFor={id}
        className="mt-3.5 block text-[11.5px] font-bold tracking-[0.12em] text-ink-subtle uppercase"
      >
        Quantity
      </label>
      <div className="mt-2 flex h-12 items-center justify-between rounded-[14px] border border-divider px-1.5 focus-within:border-accent lg:h-11">
        <button
          type="button"
          aria-label="Decrease quantity"
          disabled={quantity <= 1}
          onClick={() => choose(String(Math.max(1, quantity - 1)))}
          className={stepButton}
        >
          −
        </button>
        <span className="flex items-baseline gap-1 font-bold text-primary">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={1}
            max={MAX_KG}
            value={text}
            onChange={(event) => choose(event.target.value)}
            onBlur={() => choose(String(quantity))}
            aria-describedby={`${id}-note`}
            style={{ width: `${Math.max(1, text.length) + 0.5}ch` }}
            className="[appearance:textfield] bg-transparent text-right text-base tabular-nums outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="text-base font-medium text-ink-subtle">kg</span>
        </span>
        <button
          type="button"
          aria-label="Increase quantity"
          onClick={() => choose(String(Math.min(MAX_KG, quantity + 1)))}
          className={stepButton}
        >
          +
        </button>
      </div>
      <p id={`${id}-note`} className="mt-2 text-[12.5px] font-medium text-ink-subtle">
        From 1 kg for feasible ingredients
      </p>
      <button
        type="button"
        aria-pressed={!!saved}
        onClick={() => (saved ? enquiryListStore.remove(slug) : add())}
        className={cn(
          "mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] text-[15.5px] font-bold transition-colors lg:h-[46px]",
          saved
            ? "border-[1.5px] border-accent bg-accent-soft text-accent-strong"
            : "bg-primary text-white hover:bg-primary-hover",
        )}
      >
        <Icon name={saved ? "check" : "plus"} strokeWidth={2.2} className="size-4" />
        {saved ? "Added to enquiry list" : "Add to enquiry list"}
      </button>
      <button
        type="button"
        onClick={() => {
          add();
          router.push(enquiryLink.href);
        }}
        className="mt-2 flex h-[46px] w-full items-center justify-center rounded-[14px] border-[1.5px] border-line-strong text-[15px] font-semibold text-primary transition-colors hover:border-primary hover:bg-frost lg:h-[42px]"
      >
        Enquire now
      </button>
    </div>
  );
}
