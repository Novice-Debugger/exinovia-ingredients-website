import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { followUpLabel } from "@/lib/crm/dates";
import { stageLabel, type Stage } from "@/lib/crm/values";

/** Building blocks for CRM screens, matching the CRM design (cards, chips, buttons, tables). */

export const btn = {
  base: "inline-flex h-[42px] items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60",
  primary: "bg-primary font-bold text-white hover:bg-crm-navy",
  outline: "border border-crm-outline bg-canvas text-primary hover:bg-crm-blue-soft",
  quiet: "text-primary hover:bg-crm-blue-soft",
  danger: "border border-crm-red/30 bg-canvas text-crm-red hover:bg-crm-red-soft",
  small: "h-9 rounded-[9px] px-3 text-[13px]",
};

export function ButtonLink({
  tone = "outline",
  small,
  className,
  ...props
}: ComponentProps<typeof Link> & { tone?: "primary" | "outline" | "quiet"; small?: boolean }) {
  return <Link {...props} className={cn(btn.base, btn[tone], small && btn.small, className)} />;
}

export function Card({
  className,
  children,
  as: Tag = "section",
  ...props
}: Omit<ComponentProps<"section">, "ref"> & { as?: "section" | "div" | "article" | "aside" }) {
  return (
    <Tag {...props} className={cn("rounded-[14px] border border-crm-line bg-canvas", className)}>
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  action,
  className,
  id,
}: {
  title: ReactNode;
  action?: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 px-[18px] py-4", className)}>
      <h2 id={id} className="font-display text-base font-bold text-crm-navy">
        {title}
      </h2>
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  crumbs,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  crumbs?: { href: string; label: string }[];
}) {
  return (
    <div className="flex flex-col gap-3">
      {crumbs && (
        <nav aria-label="Breadcrumb" className="text-[13px] text-crm-muted">
          {crumbs.map((c, i) => (
            <span key={c.href}>
              {i > 0 && " / "}
              <Link href={c.href} className="text-primary hover:underline">
                {c.label}
              </Link>
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
            {title}
          </h1>
          {description && <p className="mt-1 text-sm text-crm-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export type Tone = "blue" | "teal" | "mint" | "purple" | "amber" | "green" | "grey" | "red";

export const toneClass: Record<Tone, string> = {
  blue: "bg-crm-blue-soft text-primary",
  teal: "bg-crm-teal-soft text-crm-teal",
  mint: "bg-crm-mint-soft text-crm-mint",
  purple: "bg-crm-purple-soft text-crm-purple",
  amber: "bg-crm-amber-soft text-crm-amber",
  green: "bg-crm-green-soft text-crm-green",
  grey: "bg-crm-grey-soft text-crm-muted",
  red: "bg-crm-red-soft text-crm-red",
};

export function Chip({
  tone = "grey",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-[9px] py-[3px] text-xs leading-[1.35] font-bold",
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export const stageTone: Record<Stage, Tone> = {
  registered: "blue",
  sourcing: "teal",
  quotes_in: "mint",
  quoted: "purple",
  won: "green",
  lost: "grey",
};

export function StageChip({ stage, className }: { stage: Stage; className?: string }) {
  return (
    <Chip tone={stageTone[stage]} className={className}>
      {stageLabel(stage)}
    </Chip>
  );
}

/** A follow-up date: red when overdue, amber today, plain later. */
export function FollowUpText({ on, prefix }: { on: string; prefix?: string }) {
  const label = followUpLabel(on);
  return (
    <span
      className={cn(
        label.tone === "danger" && "font-bold text-crm-red",
        label.tone === "warning" && "font-bold text-crm-amber",
      )}
    >
      {prefix ? `${prefix} · ` : ""}
      {label.text}
    </span>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="font-display text-base font-bold text-crm-navy">{title}</p>
      {children && <div className="mt-1.5 text-sm text-crm-muted">{children}</div>}
    </div>
  );
}

export const table = {
  wrap: "overflow-x-auto",
  table: "w-full border-collapse text-[13.5px]",
  headRow:
    "bg-crm-head text-left text-[11.5px] font-bold tracking-[0.08em] text-crm-muted uppercase",
  th: "px-2 py-2.5 first:pl-[18px] last:pr-[18px] font-bold",
  row: "hover:bg-crm-hover",
  td: "border-t border-crm-row px-2 py-3 align-top first:pl-[18px] last:pr-[18px]",
};

export const field = {
  label: "mb-1 block text-[12.5px] font-semibold text-crm-body",
  input:
    "h-[42px] w-full rounded-[10px] border border-crm-line bg-canvas px-3 text-sm text-ink placeholder:text-crm-muted/80 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none",
  textarea:
    "min-h-[84px] w-full rounded-[10px] border border-crm-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-crm-muted/80 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none",
  hint: "mt-1 text-xs text-crm-muted",
};

export const mono = "font-mono text-[13px] font-semibold text-primary";
