import { cn } from "@/lib/utils";

/** Section label from the site design: a short cyan rule followed by uppercase text. */
export function SectionEyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-2.5 text-[12.5px] font-bold tracking-[0.14em] text-teal-text uppercase",
        className,
      )}
    >
      <span aria-hidden="true" className="h-0.5 w-[22px] shrink-0 bg-accent" />
      {children}
    </p>
  );
}

/**
 * Section heading from the site design: navy Red Hat Display, with the closing phrase (`accent`) in
 * light Fraunces italic. `title` lines are separated by "\n". The accent starts a new line
 * (`always`), only from `lg` (`lg`), or follows on the same line (`never`).
 */
export function SectionTitle({
  id,
  title,
  accent,
  accentBreak = "always",
  tone = "light",
  size = "text-[1.75rem] leading-[1.18] lg:text-[2.625rem] lg:leading-[1.12]",
  className,
  as: Heading = "h2",
}: {
  id?: string;
  title: string;
  accent?: string;
  accentBreak?: "always" | "lg" | "never";
  tone?: "light" | "dark";
  /** Font size and line height classes, phone first (cn() does not merge conflicting classes). */
  size?: string;
  className?: string;
  as?: "h1" | "h2";
}) {
  const lines = title.split("\n");
  return (
    <Heading
      id={id}
      className={cn(
        "font-display font-bold tracking-[-0.02em] text-wrap",
        size,
        tone === "light" ? "text-primary" : "text-white",
        className,
      )}
    >
      {lines.map((line, index) => (
        <span key={line}>
          {index > 0 && <br />}
          {line}
        </span>
      ))}
      {accent && (
        <>
          {accentBreak === "always" ? <br /> : " "}
          {accentBreak === "lg" && <br className="max-lg:hidden" />}
          <span
            className={cn(
              "font-accent font-light italic",
              tone === "light" ? "text-teal" : "text-cyan-light",
            )}
          >
            {accent}
          </span>
        </>
      )}
    </Heading>
  );
}
