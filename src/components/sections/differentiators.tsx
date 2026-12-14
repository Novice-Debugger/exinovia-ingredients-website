import { Icon } from "@/components/ui/icon";
import type { BrandFoundation } from "@/lib/content/types";

/** The four dimensions of differentiation: what, how much, how, and as needs evolve. */
export function Differentiators({ items }: { items: BrandFoundation["differentiators"] }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.title} className="rounded-card border border-line p-6">
          <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Icon name={item.icon} className="size-5" />
          </span>
          <h3 className="mt-5 text-xs font-semibold tracking-wide text-ink-subtle uppercase">
            {item.title}
          </h3>
          <p className="mt-1.5 font-semibold text-ink">{item.expression}</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.body}</p>
        </div>
      ))}
    </div>
  );
}
