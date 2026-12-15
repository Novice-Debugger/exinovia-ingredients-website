import { brand } from "@content/brand";
import { company } from "@content/company";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { CertBadge } from "@/components/ui/cert-badge";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import {
  catalogueLink,
  enquiryLink,
  type FooterItem,
  footerCategoryLinks,
  footerCompany,
  footerLegal,
} from "@/config/navigation";
import { getCatalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { cn, telLink } from "@/lib/utils";
import { SocialLinks } from "./social-links";

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

/** Website shown in the contact column; plain text until the domain points at this site. */
const WEBSITE = "www.exinovia.com";

const headingClass = "font-sans text-[13px] font-bold tracking-[0.14em] text-ink-subtle uppercase";

/** A footer entry: a link when it has an address, otherwise plain text (see `FooterItem`). */
function FooterEntry({
  item,
  className,
  short = false,
}: {
  item: FooterItem;
  className?: string;
  short?: boolean;
}) {
  const label = short ? (item.shortLabel ?? item.label) : item.label;
  return item.href ? (
    <Link href={item.href} className={cn("transition-colors hover:text-teal", className)}>
      {label}
    </Link>
  ) : (
    <span className={className}>{label}</span>
  );
}

export function SiteFooter() {
  const { contact } = company;
  const ingredients: FooterItem[] = [
    ...getCatalog().segments.map((segment) => ({
      label: segment.label,
      href: footerCategoryLinks ? segmentHref(segment) : null,
    })),
    { label: "Product catalogue", href: footerCategoryLinks ? catalogueLink.href : null },
  ];
  const columns = [
    { title: "Ingredients", items: ingredients },
    { title: "Company", items: footerCompany },
  ];

  const certifications = (
    <div className="flex items-center gap-2.5 lg:gap-3.5">
      {company.certifications.map((cert, index) => (
        <div key={cert.name} className="contents">
          {index > 0 && (
            <span aria-hidden="true" className="mx-1 h-[26px] w-px bg-divider lg:mx-0 lg:h-7" />
          )}
          <CertBadge lines={cert.seal} tone="white" className="size-9 lg:size-10" />
          <span className="text-xs leading-[1.35] font-semibold text-primary lg:text-[12.5px]">
            {cert.name}
            <br />
            {cert.status}
          </span>
        </div>
      ))}
    </div>
  );

  const gstin = company.registration.gstin && (
    <p className="inline-flex items-center gap-2 rounded-[10px] border border-divider bg-canvas px-3 py-1.5 text-[12.5px] font-semibold text-primary">
      <span className="font-bold tracking-[0.08em] text-ink-subtle">GSTIN</span>
      {company.registration.gstin}
    </p>
  );

  return (
    <div className="mt-[72px] lg:px-8">
      <footer className="relative mx-auto max-w-[1376px] overflow-hidden rounded-t-[28px] bg-surface px-5 pt-10 lg:rounded-t-[48px] lg:px-12 lg:pt-16">
        <Topo name="footer" mobile="footer-mobile" className="opacity-50 lg:opacity-55" />

        <div className="relative lg:grid lg:grid-cols-[1.35fr_0.9fr_0.8fr_1fr] lg:gap-10">
          {/* Brand */}
          <div>
            <Logo imageClassName="h-[38px] lg:h-[46px]" />
            <p className="mt-3.5 text-sm leading-[1.6] text-ink-muted lg:mt-[18px] lg:text-[14.5px]">
              Exinovia Ingredients is an ingredient partner for cosmetic raw materials, herbal
              extracts, essential oils, vitamins, minerals and nutraceutical ingredients, from 1 kg
              for feasible ingredients.
            </p>
            <p className="mt-2.5 font-accent text-[19px] font-light text-teal-text italic lg:mt-3.5">
              {brand.tagline.text}
            </p>

            {/* Phones: quick contact cards come before the link lists. */}
            <div className="mt-[22px] flex flex-col gap-2 lg:hidden">
              <a
                href={telLink(contact.phone)}
                className="flex h-[50px] items-center gap-3 rounded-[14px] border border-line bg-canvas px-3.5 text-[14.5px] font-semibold text-primary"
              >
                <Icon name="phone" strokeWidth={1.75} className="size-[17px] text-teal" />
                {contact.phone}
              </a>
              <a
                href={`mailto:${contact.email}`}
                className="flex h-[50px] items-center gap-3 rounded-[14px] border border-line bg-canvas px-3.5 text-[14.5px] font-semibold text-primary"
              >
                <Icon name="mail" strokeWidth={1.75} className="size-[17px] text-teal" />
                {contact.email}
              </a>
            </div>

            <div className="mt-5 hidden lg:block">{certifications}</div>
            <div className="mt-3 hidden lg:block">{gstin}</div>
          </div>

          {/* Link columns: open lists from lg, collapsible on phones. */}
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title} className="hidden lg:block">
              <h2 className={cn(headingClass, "mb-4")}>{column.title}</h2>
              <ul className="flex flex-col gap-2.5 text-[14.5px] font-medium text-ink-soft">
                {column.items.map((item) => (
                  <li key={item.label}>
                    <FooterEntry item={item} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="mt-5 border-t border-divider lg:hidden">
            {columns.map((column) => (
              <details key={column.title} className="group border-b border-divider">
                <summary className="flex h-[54px] cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
                  <h2 className="font-display text-[15px] font-bold text-primary">
                    {column.title}
                  </h2>
                  <Icon
                    name="chevron-down"
                    strokeWidth={2}
                    className="size-[18px] text-primary transition-transform group-open:rotate-180"
                  />
                </summary>
                <ul className="flex flex-col gap-2.5 pb-3.5 text-sm font-medium text-ink-soft">
                  {column.items.map((item) => (
                    <li key={item.label}>
                      <FooterEntry item={item} />
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>

          {/* Contact */}
          <div className="hidden lg:block">
            <h2 className={cn(headingClass, "mb-4")}>Contact</h2>
            <ul className="flex flex-col gap-3 text-[14.5px] font-semibold text-primary">
              <li className="flex items-center gap-2.5">
                <Icon name="phone" strokeWidth={1.75} className="size-[17px] text-teal" />
                <a href={telLink(contact.phone)} className="hover:text-teal">
                  {contact.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Icon name="mail" strokeWidth={1.75} className="size-[17px] text-teal" />
                <a href={`mailto:${contact.email}`} className="hover:text-teal">
                  {contact.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Icon name="globe" strokeWidth={1.75} className="size-[17px] text-teal" />
                <span>{WEBSITE}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Icon name="map-pin" strokeWidth={1.75} className="size-[17px] text-teal" />
                <span>{company.address.country}</span>
              </li>
            </ul>
            <Link
              href={enquiryLink.href}
              className="mt-[22px] inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-[14.5px] font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              {enquiryLink.label} <Icon name="arrow-right" strokeWidth={2} className="size-3.5" />
            </Link>
            <h2 className={cn(headingClass, "mt-[26px] mb-3")}>Follow us</h2>
            <SocialLinks />
          </div>

          {/* Phones: certifications, GSTIN and social profiles close the footer. */}
          <div className="lg:hidden">
            <div className="mt-5">{certifications}</div>
            <div className="mt-3">{gstin}</div>
            <div className="mt-[22px] flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">
                Follow us
              </h2>
              <SocialLinks size="lg" />
            </div>
          </div>
        </div>

        <div className="relative mt-6 border-t border-divider pt-[18px] pb-7 text-[12.5px] leading-[1.7] font-medium text-ink-subtle lg:mt-14 lg:flex lg:h-16 lg:items-center lg:justify-between lg:py-0 lg:text-[13px] lg:leading-normal">
          <p>
            © <CopyrightYear /> {company.name}
            <span className="lg:hidden"> · {company.address.country}</span>
            <span className="max-lg:hidden">. All rights reserved.</span>
          </p>
          <ul className="mt-1.5 flex gap-[18px] lg:mt-0 lg:gap-6">
            {footerLegal.map((item) => (
              <li key={item.label}>
                <FooterEntry item={item} className="lg:hidden" short />
                <FooterEntry item={item} className="max-lg:hidden" />
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </div>
  );
}
