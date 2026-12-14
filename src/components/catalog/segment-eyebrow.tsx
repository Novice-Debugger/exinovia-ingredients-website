import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import type { Segment } from "@/lib/catalog";

/** Segment identity: accent icon, segment name (optionally as a heading) and approved headline. */
export function SegmentEyebrow({
  segment,
  as: Name = "span",
  id,
}: {
  segment: Segment;
  as?: "span" | "h2" | "h3";
  id?: string;
}) {
  return (
    <div
      style={{ "--segment-accent": segment.accent } as CSSProperties}
      className="flex items-center gap-3"
    >
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--segment-accent)] text-white">
        <Icon name={segment.icon} className="size-5" />
      </span>
      <div>
        <Name
          id={id}
          className={
            Name === "span" ? "block text-sm font-semibold text-ink" : "text-xl font-bold text-ink"
          }
        >
          {segment.name}
        </Name>
        <p className="font-accent text-[var(--segment-accent)]">{segment.headline}</p>
      </div>
    </div>
  );
}
