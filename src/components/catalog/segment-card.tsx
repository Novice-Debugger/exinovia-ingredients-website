import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import type { Segment } from "@/lib/catalog";
import { pluralize } from "@/lib/utils";

/** Portfolio segment card with its approved headline and accent colour (always paired with text). */
export function SegmentCard({ segment, href }: { segment: Segment; href: string }) {
  return (
    <Link
      href={href}
      style={{ "--segment-accent": segment.accent } as CSSProperties}
      className="group relative flex h-full reveal flex-col overflow-hidden rounded-card border border-line bg-canvas p-6 transition-all hover:shadow-lift"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-[var(--segment-accent)]"
      />
      <span className="inline-flex size-12 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--segment-accent)_12%,white)] text-[var(--segment-accent)]">
        <Icon name={segment.icon} className="size-6" />
      </span>
      <h3 className="mt-5 text-xl font-bold text-ink">{segment.name}</h3>
      <p className="mt-1 font-accent text-lg text-[var(--segment-accent)]">{segment.headline}</p>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{segment.summary}</p>
      <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-sm">
        <span className="text-ink-subtle">{pluralize(segment.productCount, "ingredient")}</span>
        <span className="inline-flex items-center gap-1 font-semibold text-primary">
          Explore{" "}
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
