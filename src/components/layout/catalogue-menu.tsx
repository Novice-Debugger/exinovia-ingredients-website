"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { catalogueLink, enquiryLink } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { isActivePath } from "./header-nav-link";
import type { MenuSegment } from "./menu-types";

/**
 * Tablet and desktop "Product Catalogue" menu: a link to the whole catalogue and the six categories,
 * centred under the button. The button opens it (click, Enter or Space) and a mouse also opens it on
 * hover; Escape, a click outside, tabbing away or choosing a link closes it. The section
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
  const active = isActivePath(usePathname(), catalogueLink.href);
  return <CatalogueMenuView segments={segments} active={active} />;
}

function CatalogueMenuView({ segments, active }: { segments: MenuSegment[]; active: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Hovering opens the menu; the click that usually follows must not immediately close it.
  const openedByHover = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const cancelClose = () => clearTimeout(closeTimer.current);

  const close = () => {
    cancelClose();
    openedByHover.current = false;
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Escape from inside the menu returns focus to the button that opened it.
      if (ref.current?.contains(document.activeElement)) buttonRef.current?.focus();
      setOpen(false);
    };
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

  useEffect(() => {
    const timer = closeTimer;
    return () => clearTimeout(timer.current);
  }, []);

  // A mouse opens the menu on hover and closes it shortly after leaving (so it survives a slightly
  // wandering pointer); touch and keyboard use the button.
  function onPointerEnter(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    cancelClose();
    if (!open) openedByHover.current = true;
    setOpen(true);
  }

  function onPointerLeave(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    cancelClose();
    closeTimer.current = setTimeout(close, 180);
  }

  // Tabbing out of the button and menu closes it (a click elsewhere is handled above).
  function onBlur(e: React.FocusEvent) {
    const next = e.relatedTarget;
    if (open && next && !ref.current?.contains(next)) close();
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
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onBlur={onBlur}
        className="relative flex h-[84px] items-center"
      >
        <button
          ref={buttonRef}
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
            "absolute top-[76px] left-1/2 w-[440px] -translate-x-1/2 rounded-3xl border border-line bg-canvas p-3.5 font-sans shadow-menu transition-[opacity,translate,visibility] duration-200 lg:top-[74px]",
            open ? "visible translate-y-0 opacity-100" : "invisible translate-y-2 opacity-0",
          )}
        >
          <span
            aria-hidden="true"
            className="absolute -top-[7px] left-1/2 -ml-[7px] size-3.5 rotate-45 border-t border-l border-line bg-canvas"
          />
          <p
            id="catalogue-menu-title"
            className="px-2.5 pb-2.5 text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase"
          >
            Categories
          </p>
          <ul aria-labelledby="catalogue-menu-title" className="flex flex-col gap-0.5">
            <li>
              <Link
                href={catalogueLink.href}
                onClick={close}
                className="flex items-center gap-2.5 rounded-[10px] bg-[#f2f7fb] px-2.5 py-[9px] text-[14.5px] font-bold text-primary transition-colors hover:bg-haze"
              >
                <span className="flex h-[30px] w-10 shrink-0 items-center justify-center rounded-md bg-primary">
                  <Icon name="grid" strokeWidth={2} className="size-4 text-white" />
                </span>
                <span className="flex-1">All ingredients</span>
                <Icon name="arrow-right" strokeWidth={2} className="size-3.5 text-teal" />
              </Link>
            </li>
            <li aria-hidden="true" className="mx-2.5 my-1.5 h-px bg-line" />
            {segments.map((segment) => (
              <li key={segment.id}>
                <Link
                  href={segment.href}
                  onClick={close}
                  className="flex items-center gap-[11px] rounded-[10px] px-2.5 py-[7px] text-[14.5px] font-medium text-ink transition-colors hover:bg-frost"
                >
                  <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-ice">
                    <Icon name={segment.icon} className="size-[17px] text-primary" />
                  </span>
                  {segment.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex flex-col items-start gap-1.5 rounded-[14px] bg-[#f7f9fc] px-4 py-3">
            <span className="inline-flex items-center gap-2.5 text-sm font-medium text-ink-muted">
              <Icon name="search" strokeWidth={1.8} className="size-[17px] shrink-0 text-teal" />
              Search by name or INCI.
            </span>
            <Link
              href={enquiryLink.href}
              onClick={close}
              className="text-sm font-semibold whitespace-nowrap text-teal-text hover:underline"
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
