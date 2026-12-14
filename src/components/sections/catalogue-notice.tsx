import { brand } from "@content/brand";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/** Distinguishes a catalogue listing from confirmed supply (brand foundation claim boundary). */
export function CatalogueNotice({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "flex gap-2.5 rounded-lg bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted",
        className,
      )}
    >
      <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <span>{brand.catalogueNotice}</span>
    </p>
  );
}
