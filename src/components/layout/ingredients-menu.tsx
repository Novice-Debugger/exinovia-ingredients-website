"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import type { MenuSegment } from "./menu-types";

/** Desktop menu of the ingredient portfolio: one link per portfolio category. */
export function IngredientsMenu({
  segments,
  totalProducts,
}: {
  segments: MenuSegment[];
  totalProducts: number;
}) {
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
    <div ref={ref} onMouseEnter={onMouseEnter} onMouseLeave={close}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="ingredients-menu"
        onClick={onClick}
        className={cn(
          "inline-flex h-10 items-center gap-1 rounded-control px-3 text-sm font-medium transition-colors",
          open ? "bg-surface text-primary" : "text-ink-muted hover:text-ink",
        )}
      >
        Ingredients
        <ChevronDown
          className={cn("size-4 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      <div
        id="ingredients-menu"
        hidden={!open}
        className="absolute inset-x-4 top-full pt-2 sm:inset-x-6 lg:inset-x-8"
      >
        <div className="rounded-card border border-line bg-canvas p-7 shadow-lift">
          <ul className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {segments.map((segment) => (
              <li key={segment.id}>
                <Link
                  href={segment.href}
                  onClick={close}
                  style={{ "--segment-accent": segment.accent } as CSSProperties}
                  className="group flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-surface"
                >
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--segment-accent)_12%,white)] text-[var(--segment-accent)]">
                    <Icon name={segment.icon} className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-baseline justify-between gap-3 font-semibold text-ink group-hover:text-primary">
                      {segment.name}
                      <span className="text-xs font-normal text-ink-subtle tabular-nums">
                        {segment.productCount}
                      </span>
                    </span>
                    <span className="block font-accent text-sm text-[var(--segment-accent)]">
                      {segment.headline}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <Link
              href="/custom-sourcing"
              onClick={close}
              className="text-sm text-ink-muted hover:text-primary"
            >
              Requirement not listed? <span className="font-semibold">Explore custom sourcing</span>
            </Link>
            <Link
              href="/products"
              onClick={close}
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Explore all {totalProducts} ingredients{" "}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
