import { cn } from "@/lib/utils";

export function SectionHeading({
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
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && (
        <p className="mb-2 text-sm font-semibold tracking-wide text-accent-strong uppercase">
          {eyebrow}
        </p>
      )}
      <Heading className="text-2xl font-bold text-ink sm:text-3xl">{title}</Heading>
      {subtitle && <p className="mt-3 text-base text-ink-muted sm:text-lg">{subtitle}</p>}
    </div>
  );
}
