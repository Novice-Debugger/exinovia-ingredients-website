import { homeContent } from "@content/pages/home";
import { pageContent } from "@content/pages/pages";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

const { pillars, eyebrow } = pageContent.catalogue.capabilities;

/** The capability pillars shown on category pages, taken from the homepage so wording stays in one place. */
const items = pillars.map((pillar) => {
  const item = homeContent.capabilities.items.find((i) => i.pillar === pillar);
  if (!item) {
    throw new Error(
      `content/pages/pages.ts catalogue.capabilities.pillars: no homepage capability named "${pillar}"`,
    );
  }
  return item;
});

/** Capability strip for category and segment landing pages (Blueprint WS06 category content). */
export function CatalogueCapabilities({ className }: { className?: string }) {
  return (
    <section aria-labelledby="catalogue-capabilities" className={cn("@container mt-16", className)}>
      <h2
        id="catalogue-capabilities"
        className="font-mono text-xs font-semibold tracking-widest text-accent-strong uppercase"
      >
        {eyebrow}
      </h2>
      <ul className="mt-5 grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-4">
        {items.map((item) => (
          <li
            key={item.pillar}
            className="flex reveal flex-col rounded-card border border-line p-5"
          >
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Icon name={item.icon} className="size-5" />
            </span>
            <p className="mt-4 text-xs font-semibold tracking-wide text-ink-subtle uppercase">
              {item.pillar}
            </p>
            <h3 className="mt-1 font-bold text-ink">{item.headline}</h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-muted">{item.body}</p>
            <Link
              href={item.link.href}
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              {item.link.label} <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
