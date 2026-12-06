import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { QuoteListButton } from "@/components/quote/quote-list-button";
import { Container } from "@/components/ui/container";
import { mainNavigation } from "@/config/navigation";
import { getCatalog } from "@/lib/catalog";
import { HeaderSearch } from "./header-search";
import type { MenuGroup } from "./menu-types";
import { MobileNav } from "./mobile-nav";
import { ProductsMenu } from "./products-menu";

export function SiteHeader() {
  const catalog = getCatalog();
  const groups: MenuGroup[] = catalog.groups.map((group) => ({
    id: group.id,
    name: group.name,
    categories: catalog
      .getCategoriesInGroup(group.id)
      .map(({ slug, name, icon, productCount }) => ({
        slug,
        name,
        icon,
        productCount,
      })),
  }));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/85">
      <Container className="relative flex h-[4.5rem] items-center gap-4 lg:gap-8">
        <Logo id="header" />
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          <ProductsMenu groups={groups} totalProducts={catalog.products.length} />
          {mainNavigation.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex h-10 items-center rounded-full px-3.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <HeaderSearch className="hidden md:block" inputClassName="w-44 xl:w-60" />
          <QuoteListButton />
          <MobileNav groups={groups} links={mainNavigation} />
        </div>
      </Container>
    </header>
  );
}
