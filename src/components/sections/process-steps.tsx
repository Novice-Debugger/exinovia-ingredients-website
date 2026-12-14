import type { TitledText } from "@/lib/content/types";
import { cn } from "@/lib/utils";

/** Numbered process (e.g. Understand → Evaluate → Adapt…). */
export function ProcessSteps({ steps, className }: { steps: TitledText[]; className?: string }) {
  return (
    <ol
      className={cn(
        "grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {steps.map((step, index) => (
        <li key={step.title} className="bg-canvas p-6">
          <span className="font-display text-sm font-semibold text-accent-strong tabular-nums">
            {String(index + 1).padStart(2, "0")}
          </span>
          <h3 className="mt-2 text-lg font-semibold text-ink">{step.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{step.body}</p>
        </li>
      ))}
    </ol>
  );
}
