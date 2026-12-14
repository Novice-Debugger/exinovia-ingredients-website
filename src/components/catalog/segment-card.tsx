import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import type { Segment } from "@/lib/catalog";
import { pluralize } from "@/lib/utils";

export function SegmentCard({ segment, href }: { segment: Segment; href: string }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-card border border-line bg-canvas p-6 transition-all hover:border-primary/30 hover:shadow-lift"
    >
      <span className="inline-flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon name={segment.icon} className="size-6" />
      </span>
      <h3 className="mt-5 text-lg font-semibold text-ink">{segment.name}</h3>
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
