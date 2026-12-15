"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import { catalogueLink, enquiryLink } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { isActivePath } from "./header-nav-link";
import type { MenuSegment } from "./menu-types";

/** Pages that belong to the Product Catalogue section of the site. */
const CATALOGUE_PATHS = ["/products", "/segments"];

/**
 * Desktop "Product Catalogue" menu: the whole catalogue on the left and the six categories beside
 * it. Opens on hover or click; Escape, a click outside or choosing a link closes it. The section
 * highlight needs the address, so it streams in where that is only known at request time.
 */
export function CatalogueMenu({ segments }: { segments: MenuSegment[] }) {
  return (
    <Suspense fallback={<CatalogueMenuView segments={segments} active={false} />}>
      <CatalogueMenuWithPath segments={segments} />
    </Suspense>
  );
}

function CatalogueMenuWithPath({ segments }: { segments: MenuSegment[] }) {
  const active = isActivePath(usePathname(), CATALOGUE_PATHS);
  return <CatalogueMenuView segments={segments} active={active} />;
}

function CatalogueMenuView({ segments, active }: { segments: MenuSegment[]; active: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // Hovering opens the menu; the click that usually follows must not immediately close it.
  const openedByHover = useRef(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const close = () => {
    openedByHover.current = false;
    setOpen(false);
  };

  function onMouseEnter() {
    if (!open) openedByHover.current = true;
    setOpen(true);
  }

  function onClick() {
    if (open && openedByHover.current) {
      openedByHover.current = false;
      return;
    }
    setOpen((value) => !value);
  }

  return (
    <>
      <div
        ref={ref}
        onMouseEnter={onMouseEnter}
        onMouseLeave={close}
        className="relative flex h-[84px] items-center"
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls="catalogue-menu"
          onClick={onClick}
          className={cn(
            "relative flex h-[84px] items-center gap-1.5 transition-colors",
            open ? "text-teal" : active ? "font-bold text-primary" : "text-ink hover:text-teal",
          )}
        >
          {catalogueLink.label}
          <Icon
            name="chevron-down"
            strokeWidth={2.2}
            className={cn("size-3 transition-transform duration-200", open && "rotate-180")}
          />
          {active && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-[22px] h-0.5 rounded-full bg-accent"
            />
          )}
        </button>

        <div
          id="catalogue-menu"
          inert={!open}
          className={cn(
            "absolute top-[74px] left-1/2 w-[780px] -translate-x-1/2 rounded-3xl border border-line bg-canvas p-3.5 font-sans shadow-menu transition-[opacity,translate,visibility] duration-200",
            open ? "visible translate-y-0 opacity-100" : "invisible translate-y-2 opacity-0",
          )}
        >
          <span
            aria-hidden="true"
            className="absolute -top-[7px] left-1/2 -ml-[7px] size-3.5 rotate-45 border-t border-l border-line bg-canvas"
          />
          <div className="grid grid-cols-[250px_1fr] gap-3.5">
            <Link
              href={catalogueLink.href}
              onClick={close}
              className="relative flex flex-col overflow-hidden rounded-[18px] bg-surface p-[22px] transition-colors hover:bg-haze"
            >
              <Topo name="menu-card" className="opacity-80" />
              <span className="relative text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">
                Browse by
              </span>
              <span className="relative mt-[18px] flex size-11 items-center justify-center rounded-[13px] bg-canvas">
                <Icon name="filter" className="size-[22px] text-primary" />
              </span>
              <span className="relative mt-3.5 font-display text-xl leading-tight font-bold text-primary">
                All ingredients
              </span>
              <span className="relative mt-1.5 text-sm leading-[1.55] text-ink-muted">
                The complete catalogue of cosmetic, herbal and nutraceutical ingredients, from 1 kg
                for feasible ingredients.
              </span>
              <span className="relative mt-auto inline-flex items-center gap-2 pt-[18px] text-[14.5px] font-semibold text-primary">
                View catalogue <Icon name="arrow-right" strokeWidth={2} className="size-[15px]" />
              </span>
            </Link>

            <div>
              <div className="flex items-baseline justify-between px-2.5 pb-2.5">
                <p className="text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">
                  Categories
                </p>
                <Link
                  href={catalogueLink.href}
                  onClick={close}
                  className="text-[12.5px] font-semibold text-teal-text hover:underline"
                >
                  View all
                </Link>
              </div>
              <ul className="flex flex-col gap-0.5">
                {segments.map((segment) => (
                  <li key={segment.id}>
                    <Link
                      href={segment.href}
                      onClick={close}
                      className="group flex items-center gap-[11px] rounded-[10px] px-2.5 py-[7px] text-[14.5px] font-medium text-ink transition-colors hover:bg-frost"
                    >
                      <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-ice transition-colors group-hover:bg-accent-soft">
                        <Icon name={segment.icon} className="size-[17px] text-primary" />
                      </span>
                      {segment.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-4 rounded-[14px] bg-surface/70 px-4 py-3">
            <span className="inline-flex items-center gap-2.5 text-sm font-medium text-ink-muted">
              <Icon name="search" strokeWidth={1.8} className="size-[17px] shrink-0 text-teal" />
              Looking for something specific? Search by ingredient or INCI name.
            </span>
            <Link
              href={enquiryLink.href}
              onClick={close}
              className="shrink-0 text-sm font-semibold text-teal-text hover:underline"
            >
              Can’t find it? Send an enquiry →
            </Link>
          </div>
        </div>
      </div>
      {/* Dims the page below the header while the menu is open (not part of the hover area). */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-x-0 top-[84px] bottom-0 -z-10 bg-[rgb(12_30_60/0.28)] transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0",
        )}
      />
    </>
  );
}
