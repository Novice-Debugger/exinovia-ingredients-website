"use client";

import { brand } from "@content/brand";
import { company } from "@content/company";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Logo } from "@/components/brand/logo";
import { Icon } from "@/components/ui/icon";
import { catalogueLink, enquiryLink } from "@/config/navigation";
import type { Link as NavLink } from "@/lib/content/types";
import { cn, telLink } from "@/lib/utils";
import { isActivePath } from "./header-nav-link";
import type { MenuSegment } from "./menu-types";
import { SocialLinks } from "./social-links";

const itemClass =
  "flex items-center justify-between border-b border-hairline px-1 py-[15px] font-display text-lg leading-[1.3]";

interface MobileNavProps {
  segments: MenuSegment[];
  items: (NavLink | "catalogue")[];
}

/**
 * Phone and tablet menu: a drawer from the right with search, the pages and quick contact. The
 * current page's marker needs the address, so it streams in where that is only known at request
 * time (see HeaderNavLink).
 */
export function MobileNav(props: MobileNavProps) {
  return (
    <Suspense fallback={<MobileNavView {...props} pathname={null} />}>
      <MobileNavWithPath {...props} />
    </Suspense>
  );
}

function MobileNavWithPath(props: MobileNavProps) {
  return <MobileNavView {...props} pathname={usePathname()} />;
}

function MobileNavView({
  segments,
  items,
  pathname,
}: MobileNavProps & { pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        className="flex size-11 items-center justify-center rounded-full bg-surface text-primary"
      >
        <Icon name="menu" strokeWidth={1.8} className="size-5" />
        <span className="sr-only">Open menu</span>
      </button>

      {/* Rendered into <body> so the sticky header cannot clip or stack above the drawer. */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 md:hidden">
            <div
              className="absolute inset-0 animate-fade-in bg-[rgb(16_34_64/0.3)] backdrop-blur-[5px]"
              onClick={close}
              aria-hidden="true"
            />
            <div
              id="mobile-nav"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="absolute inset-y-0 right-0 flex w-[min(345px,calc(100%-45px))] animate-drawer-in flex-col overflow-hidden rounded-l-[22px] bg-canvas shadow-drawer"
            >
              <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-hairline pr-2.5 pl-[18px]">
                {/* Choosing the logo (a link home) also closes the drawer. */}
                <div onClick={close}>
                  <Logo imageClassName="h-[26px]" />
                </div>
                <button
                  type="button"
                  onClick={close}
                  className="flex size-11 items-center justify-center rounded-full bg-surface text-primary"
                >
                  <Icon name="close" strokeWidth={2} className="size-5" />
                  <span className="sr-only">Close menu</span>
                </button>
              </div>

              <div className="flex flex-1 flex-col overflow-y-auto">
                <Form
                  action="/ingredients"
                  role="search"
                  onSubmit={close}
                  className="mx-4 mt-3.5 flex h-12 shrink-0 items-center gap-2 rounded-[14px] bg-surface px-3 focus-within:ring-2 focus-within:ring-accent"
                >
                  <Icon
                    name="search"
                    strokeWidth={1.75}
                    className="size-[19px] shrink-0 text-primary"
                  />
                  <input
                    type="search"
                    name="q"
                    enterKeyHint="search"
                    aria-label="Search ingredients"
                    placeholder="Search name, INCI or CAS"
                    className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle"
                  />
                </Form>

                <nav aria-label="Mobile" className="px-4 pt-1.5">
                  {items.map((item) =>
                    item === "catalogue" ? (
                      <details key={item} className="group border-b border-hairline">
                        <summary
                          className={cn(
                            itemClass,
                            "cursor-pointer list-none border-b-0 font-semibold text-ink [&::-webkit-details-marker]:hidden",
                          )}
                        >
                          {catalogueLink.label}
                          <Icon
                            name="chevron-down"
                            strokeWidth={2}
                            className="size-5 transition-transform group-open:rotate-180"
                          />
                        </summary>
                        <div className="pb-3">
                          <details open className="group/cat mt-1.5 border-t border-hairline">
                            <summary className="flex cursor-pointer list-none items-center justify-between px-1.5 py-3.5 text-[12.5px] font-bold tracking-[0.12em] text-ink-subtle uppercase [&::-webkit-details-marker]:hidden">
                              Categories
                              <Icon
                                name="chevron-down"
                                strokeWidth={2}
                                className="size-4 transition-transform group-open/cat:rotate-180"
                              />
                            </summary>
                            <ul className="pb-2.5">
                              <li>
                                <Link
                                  href={catalogueLink.href}
                                  onClick={close}
                                  className="flex items-center gap-3 rounded-[10px] bg-[#f2f7fb] px-2 py-2.5 text-[14.5px] leading-[1.3] font-bold text-primary hover:bg-haze"
                                >
                                  <span className="flex h-[30px] w-10 shrink-0 items-center justify-center rounded-md bg-primary">
                                    <Icon
                                      name="grid"
                                      strokeWidth={2}
                                      className="size-4 text-white"
                                    />
                                  </span>
                                  <span className="flex-1">All ingredients</span>
                                  <Icon
                                    name="arrow-right"
                                    strokeWidth={2}
                                    className="size-3.5 text-teal"
                                  />
                                </Link>
                              </li>
                              <li aria-hidden="true" className="mx-2 my-1.5 h-px bg-hairline" />
                              {segments.map((segment) => (
                                <li key={segment.id}>
                                  <Link
                                    href={segment.href}
                                    onClick={close}
                                    className="flex items-center gap-3 rounded-[10px] px-1.5 py-[9px] text-sm leading-[1.3] font-medium text-ink hover:bg-frost"
                                  >
                                    <Image
                                      src={segment.image}
                                      alt=""
                                      width={80}
                                      height={60}
                                      sizes="40px"
                                      className="h-[30px] w-10 shrink-0 rounded-md object-cover"
                                    />
                                    {segment.label}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </details>
                        </div>
                      </details>
                    ) : (
                      <MenuLink
                        key={item.href}
                        item={item}
                        active={pathname !== null && isActivePath(pathname, item.href)}
                        onNavigate={close}
                      />
                    ),
                  )}
                </nav>

                <div className="flex-1" />

                <div className="px-4 pt-[18px] pb-[22px]">
                  <Link
                    href={enquiryLink.href}
                    onClick={close}
                    className="flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-primary text-[15px] font-bold text-white"
                  >
                    {enquiryLink.label}
                    <Icon name="arrow-right" strokeWidth={2} className="size-[15px]" />
                  </Link>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                    <a
                      href={telLink(company.contact.phone)}
                      className="flex h-[46px] items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-line-strong text-[14.5px] font-semibold text-primary"
                    >
                      <Icon name="phone" strokeWidth={1.75} className="size-[17px]" /> Call
                    </a>
                    <a
                      href={`mailto:${company.contact.email}`}
                      className="flex h-[46px] items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-line-strong text-[14.5px] font-semibold text-primary"
                    >
                      <Icon name="mail" strokeWidth={1.75} className="size-[17px]" /> Email
                    </a>
                  </div>
                  <div className="mt-4 flex flex-col items-start gap-2.5">
                    <span className="font-accent text-base font-light text-teal-text italic">
                      {brand.tagline.text}
                    </span>
                    <SocialLinks size="sm" />
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

function MenuLink({
  item,
  active,
  onNavigate,
}: {
  item: NavLink;
  active: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(itemClass, active ? "font-bold text-primary" : "font-semibold text-ink")}
    >
      {item.label}
      {active && <span aria-hidden="true" className="size-2 rounded-full bg-accent" />}
    </Link>
  );
}
