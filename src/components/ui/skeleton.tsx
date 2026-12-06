import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Placeholder block for loading states. Size it to match the content it stands in for. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-surface-strong", className)}
      {...props}
    />
  );
}
