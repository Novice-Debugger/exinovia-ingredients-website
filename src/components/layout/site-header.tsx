import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { EnquiryCount } from "@/components/enquiry/enquiry-count";
import { Container } from "@/components/ui/container";
import { enquiryLink, mainNavigation } from "@/config/navigation";
import { buildMenu } from "./build-menu";
import { CatalogueMenu } from "./catalogue-menu";
import { HeaderNavLink } from "./header-nav-link";
import { MobileNav } from "./mobile-nav";

export function SiteHeader() {
  const segments = buildMenu();

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-canvas">
      <Container
        size="wide"
        className="flex h-[60px] items-center justify-between md:grid md:h-[84px] md:grid-cols-[auto_1fr_auto] md:gap-3.5 md:px-[22px] lg:grid-cols-[1fr_auto_1fr] lg:gap-0"
      >
        <Logo eager imageClassName="h-[30px] md:h-[34px] lg:h-11" className="justify-self-start" />
        <nav
          aria-label="Main"
          className="hidden items-center justify-center gap-[13px] font-display text-[13.5px] font-medium md:flex lg:gap-8 lg:text-[15px]"
        >
          {mainNavigation.map((item) =>
            item === "catalogue" ? (
              <CatalogueMenu key={item} segments={segments} />
            ) : (
              <HeaderNavLink key={item.href} href={item.href}>
                {item.label}
              </HeaderNavLink>
            ),
          )}
        </nav>
        <div className="flex items-center justify-end gap-2">
          <Link
            href={enquiryLink.href}
            className="inline-flex h-[38px] items-center rounded-full bg-primary px-4 text-[13px] font-semibold text-white transition-colors hover:bg-primary-hover md:h-10 md:text-[13.5px] lg:h-[46px] lg:px-6 lg:text-[15px]"
          >
            <span className="md:hidden">Enquire</span>
            <span className="hidden md:inline">Enquire now</span>
            <EnquiryCount />
          </Link>
          <MobileNav segments={segments} items={mainNavigation} />
        </div>
      </Container>
    </header>
  );
}
