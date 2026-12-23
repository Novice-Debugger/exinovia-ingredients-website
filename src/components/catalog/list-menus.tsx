import type { MouseEvent } from "react";
import { cn } from "@/lib/utils";

/**
 * One letter of the catalogue's A–Z grid (in the filter column). Letters without ingredients are
 * shown, but are not links.
 */
export function LetterLink({
  letter,
  current,
  available,
  href,
  onFollow,
}: {
  /** "" is the "All" link. */
  letter: string;
  current: boolean;
  available: boolean;
  href: string;
  onFollow: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const shape = "flex h-8 items-center justify-center rounded-lg text-[13px] font-bold";
  if (!available) {
    return (
      <span className={cn(shape, "text-rail")}>
        {letter}
        <span className="sr-only"> (no ingredients)</span>
      </span>
    );
  }
  return (
    <a
      href={href}
      onClick={onFollow}
      aria-current={current ? "true" : undefined}
      className={cn(
        shape,
        "transition-colors",
        current ? "bg-primary text-white" : "text-primary hover:bg-accent-soft",
      )}
    >
      {letter || "All"}
    </a>
  );
}
