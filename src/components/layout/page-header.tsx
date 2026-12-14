import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/catalog/breadcrumbs";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";

export function PageHeader({
  title,
  description,
  breadcrumbs,
  eyebrow,
  children,
}: {
  title: string;
  description?: string;
  breadcrumbs?: Crumb[];
  eyebrow?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="border-b border-line bg-gradient-to-b from-primary-soft/70 to-canvas">
      <Container className="py-10 sm:py-14">
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
        {eyebrow && <div className="mt-6">{eyebrow}</div>}
        <h1 className="mt-4 max-w-3xl text-[2rem] font-bold text-ink sm:text-5xl">{title}</h1>
        {description && (
          <p className="mt-4 max-w-2xl text-base text-ink-muted sm:text-lg">{description}</p>
        )}
        {children}
      </Container>
    </div>
  );
}

/** Loading placeholder with the same footprint as <PageHeader>. */
export function PageHeaderSkeleton() {
  return (
    <div className="border-b border-line bg-gradient-to-b from-primary-soft/70 to-canvas">
      <Container className="py-10 sm:py-14">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="mt-6 h-8 w-40" />
        <Skeleton className="mt-5 h-10 w-full max-w-md" />
        <Skeleton className="mt-5 h-5 w-full max-w-2xl" />
        <Skeleton className="mt-2 h-5 w-full max-w-xl" />
        <span className="sr-only">Loading…</span>
      </Container>
    </div>
  );
}
