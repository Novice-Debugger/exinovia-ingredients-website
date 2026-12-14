"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import type { MenuSegment } from "./menu-types";

/** Desktop mega-menu of the ingredient portfolio: segments and their categories. */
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
          <div className="gap-10 lg:columns-3">
            {segments.map((segment) => (
              <div key={segment.id} className="mb-7 break-inside-avoid">
                <Link
                  href={segment.href}
                  onClick={close}
                  className="group flex items-center gap-2.5 font-semibold text-ink hover:text-primary"
                >
                  <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Icon name={segment.icon} className="size-4" />
                  </span>
                  {segment.name}
                </Link>
                <ul className="mt-2 ml-4 space-y-0.5 border-l border-line pl-5">
                  {segment.categories.map((category) => (
                    <li key={category.slug}>
                      <Link
                        href={`/categories/${category.slug}`}
                        onClick={close}
                        className="flex items-baseline justify-between gap-3 py-1 text-sm text-ink-muted hover:text-primary"
                      >
                        <span>{category.name}</span>
                        <span className="text-xs text-ink-subtle tabular-nums">
                          {category.productCount}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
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
