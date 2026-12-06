import { cn } from "@/lib/utils";

export function controlStyles(hasError?: boolean, className?: string) {
  return cn(
    "rounded-lg border bg-canvas px-3 text-sm text-ink placeholder:text-ink-subtle transition-colors",
    "focus:border-accent focus:ring-accent/25 focus:ring-4 focus:outline-none",
    hasError ? "border-danger" : "border-line-strong",
    className,
  );
}
