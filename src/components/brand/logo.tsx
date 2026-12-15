import Image from "next/image";
import Link from "next/link";
import { company } from "@content/company";
import { cn } from "@/lib/utils";

/** The official horizontal logo files (founder-supplied vectors in public/brand/). */
const LOGO = {
  color: "/brand/exinovia-logo.svg",
  inverse: "/brand/exinovia-logo-white.svg",
};
/** Intrinsic size of the logo artwork (its viewBox), for the aspect ratio. */
const WIDTH = 986;
const HEIGHT = 363;

export function Logo({
  tone = "color",
  className,
  imageClassName = "h-11",
  eager = false,
}: {
  /** `color` for light backgrounds, `inverse` (white) for dark/brand backgrounds. */
  tone?: "color" | "inverse";
  className?: string;
  /** Height of the artwork (the width follows), e.g. `h-[30px] lg:h-11`. */
  imageClassName?: string;
  /** Load immediately rather than lazily (the header logo is above the fold on every page). */
  eager?: boolean;
}) {
  return (
    <Link
      href="/"
      className={cn("inline-flex shrink-0 items-center", className)}
      aria-label={`${company.name}, home`}
    >
      <Image
        src={LOGO[tone]}
        alt=""
        width={WIDTH}
        height={HEIGHT}
        unoptimized
        loading={eager ? "eager" : "lazy"}
        className={cn("w-auto", imageClassName)}
      />
    </Link>
  );
}
