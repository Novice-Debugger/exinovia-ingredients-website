"use client";

import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useQuoteList } from "./quote-store";

export function QuoteListButton({ className }: { className?: string }) {
  const { count, ready } = useQuoteList();
  const label =
    ready && count > 0 ? `Quote list, ${count} item${count === 1 ? "" : "s"}` : "Quote list";

  return (
    <Link
      href="/quote"
      aria-label={label}
      className={cn(
        "relative inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover",
        className,
      )}
    >
      <ClipboardList className="size-4" aria-hidden="true" />
      <span className="hidden sm:inline">Quote list</span>
      {ready && count > 0 && (
        <span
          key={count}
          className="inline-flex min-w-5 animate-[pulse_0.6s_ease-out_1] items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-ink"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
