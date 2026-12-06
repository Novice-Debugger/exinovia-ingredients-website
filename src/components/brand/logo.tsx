import Link from "next/link";
import { company } from "@content/company";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo-mark";

export function Logo({
  id,
  tone = "color",
  className,
}: {
  id: string;
  tone?: "color" | "inverse";
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label={`${company.name}, home`}
    >
      <LogoMark
        id={id}
        tone={tone}
        className="h-10 w-auto shrink-0 transition-transform group-hover:rotate-[-8deg]"
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[1.3rem] font-bold tracking-tight",
            tone === "color" ? "text-primary" : "text-white",
          )}
        >
          {company.wordmark.primary}
        </span>
        <span
          className={cn(
            "mt-1 font-display text-[0.56rem] font-medium tracking-[0.38em]",
            tone === "color" ? "text-accent-strong" : "text-accent",
          )}
        >
          {company.wordmark.secondary}
        </span>
      </span>
    </Link>
  );
}
