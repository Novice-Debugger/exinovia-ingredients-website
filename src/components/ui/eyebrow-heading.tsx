import { cn } from "@/lib/utils";

/** Section heading with a small uppercase eyebrow, the standard section opener across the site. */
export function EyebrowHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  className,
  as: Heading = "h2",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && (
        <p className="text-sm font-semibold tracking-wide text-accent-strong uppercase">
          {eyebrow}
        </p>
      )}
      <Heading className="mt-2 text-[1.75rem] font-bold text-ink sm:text-4xl">{title}</Heading>
      {subtitle && (
        <p className="mt-3 text-base leading-relaxed text-ink-muted sm:text-lg">{subtitle}</p>
      )}
    </div>
  );
}
