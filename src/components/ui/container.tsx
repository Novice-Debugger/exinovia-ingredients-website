import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const sizes = {
  default: "max-w-7xl px-4 sm:px-6 lg:px-8",
  /**
   * The 2026 site design: full width with side margins of 20 px on phones, 72 px from 1280 px,
   * growing with the screen to 96 px at 1920 px (5vw). On wider screens the content stays 1728 px wide
   * and centred. Keep in step with --pad in `hero-scale`.
   */
  wide: "px-5 sm:px-8 lg:px-10 xl:px-[max(72px,min(5vw,96px),(100vw-1728px)/2)]",
};

export function Container({
  className,
  size = "default",
  ...props
}: ComponentProps<"div"> & { size?: keyof typeof sizes }) {
  return <div className={cn("mx-auto w-full", sizes[size], className)} {...props} />;
}
