import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Topographic line pattern from the site design, drawn behind a panel's content. `name` is a file in
 * `public/patterns/`; `mobile` is the narrower drawing used below `breakpoint` (`lg` unless set).
 * The parent must be `relative` (and usually `overflow-hidden`); set the pattern's strength with an
 * opacity class.
 */
export function Topo({
  name,
  mobile = name,
  breakpoint = "lg",
  className,
}: {
  name: string;
  mobile?: string;
  breakpoint?: "md" | "lg";
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      style={
        {
          "--topo": `url(/patterns/${name}.svg)`,
          "--topo-mobile": `url(/patterns/${mobile}.svg)`,
        } as CSSProperties
      }
      className={cn(
        "pointer-events-none absolute inset-0 bg-(image:--topo-mobile) bg-cover bg-center",
        breakpoint === "md" ? "md:bg-(image:--topo)" : "lg:bg-(image:--topo)",
        className,
      )}
    />
  );
}
