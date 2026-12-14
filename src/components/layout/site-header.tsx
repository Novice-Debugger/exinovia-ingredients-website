import { ClipboardList, Search } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { mainNavigation } from "@/config/navigation";
import { getCatalog } from "@/lib/catalog";
import { buildMenu } from "./build-menu";
import { HeaderSearch } from "./header-search";
import { IngredientsMenu } from "./ingredients-menu";
import { MobileNav } from "./mobile-nav";

export function SiteHeader() {
  const segments = buildMenu();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/85">
      <Container className="relative flex h-[4.5rem] items-center gap-4 lg:gap-6">
        <Logo eager />
        <nav aria-label="Main" className="hidden items-center gap-0.5 lg:flex">
          {mainNavigation.map((item) =>
            item === "ingredients" ? (
              <IngredientsMenu
                key={item}
                segments={segments}
                totalProducts={getCatalog().products.length}
              />
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex h-10 items-center rounded-control px-3 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <HeaderSearch className="hidden 2xl:block" inputClassName="w-56" />
          <Link
            href="/products"
            className="hidden size-10 items-center justify-center rounded-control text-ink-muted hover:bg-surface hover:text-ink md:inline-flex 2xl:hidden"
          >
            <Search className="size-5" aria-hidden="true" />
            <span className="sr-only">Search ingredients</span>
          </Link>
          <ButtonLink href="/quote" size="sm" className="h-10 px-4">
            <ClipboardList className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Submit Your Requirements</span>
            <span className="sm:hidden">Enquire</span>
          </ButtonLink>
          <MobileNav segments={segments} items={mainNavigation} />
        </div>
      </Container>
    </header>
  );
}
