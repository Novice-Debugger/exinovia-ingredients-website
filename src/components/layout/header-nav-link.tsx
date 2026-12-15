"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

/** Whether `pathname` is within the section that `href` opens. */
export function isActivePath(pathname: string, href: string | readonly string[]): boolean {
  const prefixes = typeof href === "string" ? [href] : href;
  return prefixes.some((prefix) =>
    prefix === "/" ? pathname === "/" : pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Desktop header link: bold navy with a cyan rule under the current section. Reading the address
 * is wrapped in Suspense: on pages whose address is only known at request time, the link first
 * renders unhighlighted (Cache Components prerendering) and the highlight streams in.
 */
export function HeaderNavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <NavLinkView href={href} active={false}>
          {children}
        </NavLinkView>
      }
    >
      <ActiveNavLink href={href}>{children}</ActiveNavLink>
    </Suspense>
  );
}

function ActiveNavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <NavLinkView href={href} active={isActivePath(usePathname(), href)}>
      {children}
    </NavLinkView>
  );
}

function NavLinkView({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-[84px] items-center transition-colors",
        active ? "font-bold text-primary" : "text-ink hover:text-teal",
      )}
    >
      {children}
      {active && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[22px] h-0.5 rounded-full bg-accent"
        />
      )}
    </Link>
  );
}
