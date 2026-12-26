"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Pop-ups inside the scrolling enquiry table are placed against the window (position: fixed), so
 * they never make the table scroll or get cut off by it. They follow their anchor on scroll and
 * resize, open upwards when there is no room below, and stay inside the window.
 */
export function useAnchoredPosition<
  A extends HTMLElement = HTMLElement,
  P extends HTMLElement = HTMLElement,
>(
  open: boolean,
  {
    width,
    align = "left",
    gap = 4,
    zIndex = 60,
  }: { width: number; align?: "left" | "right"; gap?: number; zIndex?: number },
) {
  const anchorRef = useRef<A | null>(null);
  const panelRef = useRef<P | null>(null);
  const [style, setStyle] = useState<CSSProperties>({ position: "fixed", visibility: "hidden" });

  const place = useCallback(() => {
    const a = anchorRef.current?.getBoundingClientRect();
    if (!a) return;
    const height = panelRef.current?.offsetHeight ?? 0;
    const w = Math.min(width, window.innerWidth - 16);
    let left = align === "right" ? a.right - w : a.left;
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
    const below = a.bottom + gap;
    const fitsBelow = below + height <= window.innerHeight - 8;
    const top = fitsBelow || a.top - gap - height < 8 ? below : a.top - gap - height;
    setStyle({ position: "fixed", top, left, width: w, zIndex });
  }, [align, gap, width, zIndex]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    // Once more after the panel has its height.
    const frame = requestAnimationFrame(place);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, place]);

  return { anchorRef, panelRef, style };
}

/**
 * Detail shown on hover or keyboard focus (buyer, +n products, last note). The trigger stays
 * readable without it; Escape hides it.
 */
export function HoverCard({
  trigger,
  children,
  align = "left",
  width = 260,
}: {
  trigger: ReactNode;
  children: ReactNode;
  align?: "left" | "right";
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const { anchorRef, panelRef, style } = useAnchoredPosition<HTMLSpanElement, HTMLSpanElement>(
    open,
    { width, align },
  );
  // A short delay before closing lets the pointer cross the gap into the card (to use its link).
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = () => {
    clearTimeout(timer.current);
    setOpen(true);
  };
  const hide = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 150);
  };
  return (
    <span
      className="relative inline-flex max-w-full"
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={show}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <span
        ref={anchorRef}
        tabIndex={0}
        className="max-w-full rounded-[4px] focus-visible:outline-2 focus-visible:outline-primary"
      >
        {trigger}
      </span>
      {open && (
        <span
          ref={panelRef}
          style={style}
          className={cn(
            "rounded-[10px] border border-crm-line bg-canvas p-3 text-left text-[12.5px] font-normal whitespace-normal text-crm-body shadow-lg",
          )}
        >
          {children}
        </span>
      )}
    </span>
  );
}
