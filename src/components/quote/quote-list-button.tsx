"use client";

import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useQuoteList } from "./quote-store";

/** Header link to the requirements list, with the number of ingredients added. */
export function QuoteListButton({ className }: { className?: string }) {
  const { count, ready } = useQuoteList();
  const label =
    ready && count > 0
      ? `Your requirements, ${count} ingredient${count === 1 ? "" : "s"}`
      : "Your requirements";

  return (
    <Link
      href="/quote"
      aria-label={label}
      className={cn(
        "relative inline-flex h-10 items-center gap-2 rounded-control bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover",
        className,
      )}
    >
      <ClipboardList className="size-4" aria-hidden="true" />
      <span className="hidden sm:inline">Requirements</span>
      {ready && count > 0 && (
        <span className="inline-flex min-w-5 items-center justify-center rounded bg-accent px-1.5 text-xs font-bold text-ink tabular-nums">
          {count}
        </span>
      )}
    </Link>
  );
}
