"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import type { MenuGroup } from "./menu-types";

/** Desktop mega-menu listing every category, grouped. Opens on hover or click. */
export function ProductsMenu({
  groups,
  totalProducts,
}: {
  groups: MenuGroup[];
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
        aria-controls="products-menu"
        onClick={onClick}
        className={cn(
          "inline-flex h-10 items-center gap-1 rounded-full px-3.5 text-sm font-medium transition-colors",
          open ? "bg-surface text-primary" : "text-ink-muted hover:text-ink",
        )}
      >
        Products
        <ChevronDown
          className={cn("size-4 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      <div
        id="products-menu"
        hidden={!open}
        className="absolute inset-x-4 top-full pt-2 sm:inset-x-6 lg:inset-x-8"
      >
        <div className="rounded-card border border-line bg-canvas p-6 shadow-lift">
          <div className="grid gap-8 lg:grid-cols-3">
            {groups.map((group) => (
              <div key={group.id}>
                <p className="mb-3 text-xs font-semibold tracking-wide text-ink-subtle uppercase">
                  {group.name}
                </p>
                <ul className="space-y-0.5">
                  {group.categories.map((category) => (
                    <li key={category.slug}>
                      <Link
                        href={`/categories/${category.slug}`}
                        onClick={close}
                        className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-surface"
                      >
                        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                          <Icon name={category.icon} className="size-4" />
                        </span>
                        <span className="flex-1 text-sm font-medium text-ink group-hover:text-primary">
                          {category.name}
                        </span>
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
          <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
            <p className="text-sm text-ink-muted">
              Can&apos;t find something? Add it to your quote as a custom item.
            </p>
            <Link
              href="/products"
              onClick={close}
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              Search all {totalProducts} products{" "}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
