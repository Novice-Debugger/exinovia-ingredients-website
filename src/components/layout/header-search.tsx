import { Search } from "lucide-react";
import Form from "next/form";
import { cn } from "@/lib/utils";

/** GET form to /ingredients?q=…; next/form makes it a client-side navigation. */
export function HeaderSearch({
  className,
  inputClassName,
}: {
  className?: string;
  inputClassName?: string;
}) {
  return (
    <Form action="/ingredients" role="search" className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle"
        aria-hidden="true"
      />
      <input
        type="search"
        name="q"
        placeholder="Search ingredients"
        aria-label="Search ingredients"
        className={cn(
          "h-10 rounded-full border border-line bg-surface pr-3 pl-9 text-sm text-ink transition-colors placeholder:text-ink-subtle focus:border-accent focus:bg-canvas focus:ring-4 focus:ring-accent/25 focus:outline-none",
          inputClassName,
        )}
      />
    </Form>
  );
}
