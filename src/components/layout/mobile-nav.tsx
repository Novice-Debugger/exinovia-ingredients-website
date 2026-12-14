"use client";

import { company } from "@content/company";
import { ChevronDown, Mail, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { Link as NavLink } from "@/lib/content/types";
import { telLink } from "@/lib/utils";
import { HeaderSearch } from "./header-search";
import type { MenuSegment } from "./menu-types";

export function MobileNav({ segments, links }: { segments: MenuSegment[]; links: NavLink[] }) {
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

      {open && (
        <div
          id="mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-50"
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
              <nav aria-label="Mobile" className="mt-5 space-y-6">
                <div>
                  <p className="mb-2 px-2 text-xs font-semibold tracking-wide text-ink-subtle uppercase">
                    Ingredient portfolio
                  </p>
                  <ul className="space-y-1">
                    {segments.map((segment) => (
                      <li key={segment.id}>
                        <details className="group">
                          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium text-ink hover:bg-surface [&::-webkit-details-marker]:hidden">
                            <Icon name={segment.icon} className="size-4 text-primary" />
                            <span className="flex-1">{segment.name}</span>
                            <ChevronDown
                              className="size-4 text-ink-subtle transition-transform group-open:rotate-180"
                              aria-hidden="true"
                            />
                          </summary>
                          <ul className="mb-2 ml-4 border-l border-line pl-4">
                            {segment.categories.map((category) => (
                              <li key={category.slug}>
                                <Link
                                  href={`/categories/${category.slug}`}
                                  onClick={close}
                                  className="block py-1.5 text-sm text-ink-muted hover:text-ink"
                                >
                                  {category.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </details>
                      </li>
                    ))}
                  </ul>
                </div>
                <ul className="space-y-1 border-t border-line pt-4">
                  {[
                    { label: "Explore Our Ingredients", href: "/products" },
                    ...links,
                    { label: "Industries & Customers", href: "/industries" },
                    { label: "FAQ", href: "/faq" },
                  ].map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={close}
                        className="block rounded-lg px-2 py-2 font-medium text-ink hover:bg-surface"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
            <div className="space-y-2 border-t border-line bg-surface px-4 py-4 text-sm">
              <a href={telLink(company.contact.phone)} className="flex items-center gap-2 text-ink">
                <Phone className="size-4 text-primary" aria-hidden="true" /> {company.contact.phone}
              </a>
              <a
                href={`mailto:${company.contact.email}`}
                className="flex items-center gap-2 text-ink"
              >
                <Mail className="size-4 text-primary" aria-hidden="true" /> {company.contact.email}
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
