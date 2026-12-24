import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { InfoBand } from "@/components/info/info-band";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { catalogueLink, enquiryLink } from "@/config/navigation";
import { getCatalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { pageMetadata } from "@/lib/seo";
import { pluralize } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "Sitemap",
  description:
    "Every main page of the Exinovia Ingredients website: the product catalogue and its categories, articles, enquiries, contact details and policies.",
  path: "/site-map",
});

interface SitemapLink {
  label: string;
  href: string;
  note?: string;
}

interface SitemapGroup {
  id: string;
  title: string;
  icon: string;
  links: SitemapLink[];
}

/** HTML sitemap for visitors (search engines read /sitemap.xml, from `src/app/sitemap.ts`). */
export default function SiteMapPage() {
  const catalog = getCatalog();
  const groups: SitemapGroup[] = [
    {
      id: "main",
      title: "Main pages",
      icon: "globe",
      links: [
        { label: "Home", href: "/" },
        { label: "About Us", href: "/about" },
        { label: "Blogs & Articles", href: "/blogs" },
        { label: "Contact Us", href: "/contact" },
      ],
    },
    {
      id: "catalogue",
      title: "Product catalogue",
      icon: "search",
      links: [
        {
          label: "All ingredients",
          href: catalogueLink.href,
          note: pluralize(catalog.products.length, "ingredient"),
        },
        ...catalog.segments.map((segment) => ({
          label: segment.label,
          href: segmentHref(segment),
          note: pluralize(segment.productCount, "ingredient"),
        })),
      ],
    },
    {
      id: "enquiries",
      title: "Enquiries and FAQs",
      icon: "quotation",
      links: [
        { label: enquiryLink.label, href: enquiryLink.href },
        { label: "Frequently asked questions", href: "/faq" },
      ],
    },
    {
      id: "policies",
      title: "Policies",
      icon: "documents",
      links: [
        { label: "Privacy policy", href: "/privacy" },
        { label: "Terms of use", href: "/terms" },
        { label: "XML sitemap", href: "/sitemap.xml", note: "For search engines" },
      ],
    },
  ];

  return (
    <>
      <InfoBand
        id="sitemap-title"
        crumbs={[{ label: "Sitemap", href: "/site-map" }]}
        eyebrow="Sitemap"
        title="Find your"
        accent="way around."
        intro={
          <p>
            Every main page of the website in one place, from the product catalogue and its
            categories to articles, enquiries and our policies.
          </p>
        }
      />

      <Container
        size="wide"
        className="mt-8 grid items-start gap-4 md:grid-cols-2 md:gap-5 lg:mt-14 lg:grid-cols-4 lg:gap-6"
      >
        {groups.map((group) => (
          <section
            key={group.id}
            aria-labelledby={`${group.id}-title`}
            className="motion-rise rounded-[22px] border border-line bg-canvas p-5 shadow-[0_14px_30px_-28px_rgb(32_75_138/0.6)] lg:p-6"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ice text-teal">
                <Icon name={group.icon} strokeWidth={1.75} className="size-5" />
              </span>
              <h2
                id={`${group.id}-title`}
                className="font-display text-[17px] font-bold text-primary lg:text-lg"
              >
                {group.title}
              </h2>
            </div>
            <ul className="mt-4 divide-y divide-hairline">
              {group.links.map((link) => (
                <li key={`${link.href}-${link.label}`}>
                  <LinkOrAnchor
                    href={link.href}
                    className="group flex min-h-11 items-center justify-between gap-3 py-2 text-[15px] font-semibold text-ink-soft transition-colors hover:text-primary"
                  >
                    <span>
                      {link.label}
                      {link.note && (
                        <span className="block text-[13px] font-medium text-ink-subtle">
                          {link.note}
                        </span>
                      )}
                    </span>
                    <Icon
                      name="chevron-right"
                      strokeWidth={2}
                      className="size-4 shrink-0 text-teal transition-transform group-hover:translate-x-0.5"
                    />
                  </LinkOrAnchor>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </Container>
    </>
  );
}

/** Next.js links for pages; a plain anchor for files such as /sitemap.xml. */
function LinkOrAnchor(props: { href: string; className: string; children: ReactNode }) {
  return props.href.endsWith(".xml") ? <a {...props} /> : <Link {...props} />;
}
