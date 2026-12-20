import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/catalog/breadcrumbs";
import { CatalogueBand } from "@/components/catalog/catalogue-band";
import { SectionTitle } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

/**
 * Opening band of the FAQ, legal and sitemap pages: the navy-to-cyan catalogue band joined to the
 * header, with breadcrumbs, an eyebrow, the page heading and an introduction.
 */
export function InfoBand({
  id,
  crumbs,
  eyebrow,
  title,
  accent,
  intro,
  className,
  children,
}: {
  /** Id of the h1, which labels the band. */
  id: string;
  crumbs: Crumb[];
  eyebrow: string;
  title: string;
  accent?: string;
  intro?: ReactNode;
  /** Padding classes (cn() does not merge, so these replace the defaults). */
  className?: string;
  children?: ReactNode;
}) {
  return (
    <CatalogueBand
      labelledBy={id}
      gradient
      className={cn(className ?? "pb-9 md:pt-5 md:pb-11 lg:pt-[22px] lg:pb-14")}
    >
      <Breadcrumbs tone="dark" items={crumbs} />
      <p className="mt-5 flex items-center gap-2.5 text-xs font-bold tracking-[0.16em] text-cyan-light uppercase lg:mt-7">
        <span aria-hidden="true" className="h-0.5 w-6 shrink-0 bg-cyan-light" />
        {eyebrow}
      </p>
      <SectionTitle
        as="h1"
        id={id}
        title={title}
        accent={accent}
        accentBreak="never"
        tone="dark"
        size="text-[2rem] leading-[1.12] md:text-[2.5rem] lg:text-[2.875rem] lg:leading-[1.08]"
        className="mt-3 lg:mt-3.5"
      />
      {intro && (
        <div className="mt-3.5 max-w-[640px] text-[15px] leading-[1.6] text-white/85 lg:mt-4 lg:text-base">
          {intro}
        </div>
      )}
      {children}
    </CatalogueBand>
  );
}
