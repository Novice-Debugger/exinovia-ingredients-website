import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import type { Segment } from "@/lib/catalog";

/**
 * Segment identity: accent icon, segment name (optionally as a heading) and approved headline.
 * `showName={false}` shows only the headline, for pages whose title is already the segment name.
 */
export function SegmentEyebrow({
  segment,
  as: Name = "span",
  id,
  showName = true,
}: {
  segment: Segment;
  as?: "span" | "h2" | "h3";
  id?: string;
  showName?: boolean;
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
        {showName && (
          <Name
            id={id}
            className={
              Name === "span"
                ? "block text-sm font-semibold text-ink"
                : "text-xl font-bold text-ink"
            }
          >
            {segment.name}
          </Name>
        )}
        <p
          className={
            showName
              ? "font-accent text-[var(--segment-accent)]"
              : "font-accent text-lg text-[var(--segment-accent)]"
          }
        >
          {segment.headline}
        </p>
      </div>
    </div>
  );
}
