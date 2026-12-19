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
        className="flex h-[60px] items-center justify-between lg:grid lg:h-[84px] lg:grid-cols-[1fr_auto_1fr]"
      >
        <Logo eager imageClassName="h-[30px] lg:h-11" className="justify-self-start" />
        <nav
          aria-label="Main"
          className="hidden items-center gap-8 font-display text-[15px] font-medium lg:flex"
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
            className="inline-flex h-[38px] items-center rounded-full bg-primary px-4 text-[13px] font-semibold text-white transition-colors hover:bg-primary-hover lg:h-[46px] lg:px-6 lg:text-[15px]"
          >
            <span className="lg:hidden">Enquire</span>
            <span className="hidden lg:inline">Enquire now</span>
            <EnquiryCount />
          </Link>
          <MobileNav segments={segments} items={mainNavigation} />
        </div>
      </Container>
    </header>
  );
}
