import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href: string;
}

/**
 * Breadcrumb trail with BreadcrumbList structured data. `tone="dark"` is for navy panels; `compact`
 * shows only a link back to the section's main page on phones.
 */
export function Breadcrumbs({
  items,
  tone = "light",
  compact = false,
}: {
  items: Crumb[];
  tone?: "light" | "dark";
  compact?: boolean;
}) {
  const trail = [{ label: "Home", href: "/" }, ...items];
  const parent = trail[1]!;
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "text-[12.5px] font-medium md:text-[13px]",
        tone === "dark" ? "text-white/80 lg:text-[13.5px]" : "text-[#4b5565]",
      )}
    >
      {compact && (
        <Link href={parent.href} className="inline-flex items-center gap-1.5 md:hidden">
          <span aria-hidden="true">←</span> {parent.label}
        </Link>
      )}
      <ol className={cn("flex flex-wrap items-center gap-y-1", compact && "max-md:hidden")}>
        {trail.map((crumb, index) => {
          const last = index === trail.length - 1;
          return (
            <li key={crumb.href}>
              {last ? (
                <span
                  aria-current="page"
                  className={cn("font-semibold", tone === "dark" ? "text-white" : "text-primary")}
                >
                  {crumb.label}
                </span>
              ) : (
                <>
                  <Link
                    href={crumb.href}
                    className={tone === "dark" ? "hover:text-white" : "hover:text-primary"}
                  >
                    {crumb.label}
                  </Link>
                  <span aria-hidden="true" className="mx-1">
                    /
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ol>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: trail.map((crumb, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: crumb.label,
            item: `${siteConfig.url}${crumb.href}`,
          })),
        }}
      />
    </nav>
  );
}
