import { cn } from "@/lib/utils";

/**
 * Round certification seal from the site design (e.g. "ISO / 9001"), drawn at 60 × 60 and scaled
 * by `className` (size-10, size-[60px] …). Decorative: the certification is always named in text.
 */
export function CertBadge({
  lines: [top, bottom],
  tone = "haze",
  className,
}: {
  lines: readonly [string, string];
  /** Fill of the seal: `haze` on white, `white` on light panels. */
  tone?: "haze" | "white";
  className?: string;
}) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" className={cn("shrink-0", className)}>
      <circle
        cx="30"
        cy="30"
        r="28"
        strokeWidth="2"
        className={cn("stroke-primary", tone === "haze" ? "fill-haze" : "fill-white")}
      />
      <circle
        cx="30"
        cy="30"
        r="22"
        fill="none"
        strokeWidth="1.2"
        strokeDasharray="2 3"
        className="stroke-accent"
      />
      <text
        x="30"
        y="28"
        textAnchor="middle"
        fontSize="12"
        fontWeight="800"
        letterSpacing=".5"
        className="fill-primary font-display"
      >
        {top}
      </text>
      <text
        x="30"
        y="40"
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="600"
        letterSpacing=".4"
        className="fill-primary font-display"
      >
        {bottom}
      </text>
      <circle cx="49" cy="11" r="8" strokeWidth="2" className="fill-accent stroke-white" />
      <path
        d="M45.6 11.2l2.3 2.3 4.2-4.6"
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-white"
      />
    </svg>
  );
}

/** Small filled check used in certification chips. */
export function CheckDot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-3.5 shrink-0", className)}>
      <circle cx="12" cy="12" r="11" className="fill-accent" />
      <path
        d="M7.5 12.3l3 3 6-6.3"
        fill="none"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-white"
      />
    </svg>
  );
}
