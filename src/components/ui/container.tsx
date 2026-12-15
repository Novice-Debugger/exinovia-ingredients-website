import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const sizes = {
  default: "max-w-7xl px-4 sm:px-6 lg:px-8",
  /** The 2026 site design: a 1440 px canvas with 72 px side margins (20 px on phones). */
  wide: "max-w-[1440px] px-5 sm:px-8 lg:px-10 xl:px-[72px]",
};

export function Container({
  className,
  size = "default",
  ...props
}: ComponentProps<"div"> & { size?: keyof typeof sizes }) {
  return <div className={cn("mx-auto w-full", sizes[size], className)} {...props} />;
}
