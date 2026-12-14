"use client";

import { company } from "@content/company";
import { Mail, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/icon";
import type { Link as NavLink } from "@/lib/content/types";
import { telLink } from "@/lib/utils";
import { HeaderSearch } from "./header-search";
import type { MenuSegment } from "./menu-types";

export function MobileNav({
  segments,
  items,
}: {
  segments: MenuSegment[];
  items: (NavLink | "ingredients")[];
}) {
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
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        className="inline-flex size-10 items-center justify-center rounded-control text-ink hover:bg-surface"
      >
        <Menu className="size-5" aria-hidden="true" />
        <span className="sr-only">Open menu</span>
      </button>

      {/* Rendered into <body>: the header's backdrop blur would otherwise confine this fixed
          drawer to the header's own box. */}
      {open &&
        createPortal(
          <div
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-0 z-50 lg:hidden"
          >
            <div className="absolute inset-0 bg-ink/40" onClick={close} aria-hidden="true" />
            <div className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-canvas shadow-2xl">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <span className="font-semibold text-ink">Menu</span>
                <button
                  type="button"
                  onClick={close}
                  className="inline-flex size-10 items-center justify-center rounded-control hover:bg-surface"
                >
                  <X className="size-5" aria-hidden="true" />
                  <span className="sr-only">Close menu</span>
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-4 py-4">
                <div onSubmit={close}>
                  <HeaderSearch inputClassName="w-full" />
                </div>
                <nav aria-label="Mobile" className="mt-5">
                  <ul className="space-y-1">
                    {items.map((item) =>
                      item === "ingredients" ? (
                        <li key={item}>
                          <Link
                            href="/products"
                            onClick={close}
                            className="block rounded-lg px-2 py-2 font-medium text-ink hover:bg-surface"
                          >
                            Ingredients
                          </Link>
                          <ul className="mt-1 mb-2 ml-2 space-y-0.5 border-l border-line pl-2">
                            {segments.map((segment) => (
                              <li key={segment.id}>
                                <Link
                                  href={segment.href}
                                  onClick={close}
                                  className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium text-ink hover:bg-surface"
                                >
                                  <Icon name={segment.icon} className="size-4 text-primary" />
                                  <span className="flex-1">{segment.name}</span>
                                  <span className="text-xs text-ink-subtle tabular-nums">
                                    {segment.productCount}
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ) : (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={close}
                            className="block rounded-lg px-2 py-2 font-medium text-ink hover:bg-surface"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ),
                    )}
                  </ul>
                </nav>
              </div>
              <div className="space-y-2 border-t border-line bg-surface px-4 py-4 text-sm">
                <a
                  href={telLink(company.contact.phone)}
                  className="flex items-center gap-2 text-ink"
                >
                  <Phone className="size-4 text-primary" aria-hidden="true" />{" "}
                  {company.contact.phone}
                </a>
                <a
                  href={`mailto:${company.contact.email}`}
                  className="flex items-center gap-2 text-ink"
                >
                  <Mail className="size-4 text-primary" aria-hidden="true" />{" "}
                  {company.contact.email}
                </a>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
