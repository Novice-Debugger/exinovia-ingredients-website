"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FilterMenu } from "@/components/catalog/filter-menu";
import { Icon } from "@/components/ui/icon";
import type { ListingOption } from "@/lib/catalog/listing";

export interface SupplierFilterValues {
  ingredient: string;
  q: string;
  location: string;
  type: string;
  status: string;
  certification: string;
  rating: string;
}

export interface SupplierFilterOptions {
  ingredients: ListingOption[];
  locations: ListingOption[];
  types: ListingOption[];
  certifications: ListingOption[];
  ratings: ListingOption[];
  statuses: ListingOption[];
}

type MenuName = "ingredient" | "location" | "type" | "certification" | "rating" | "status";

const PATH = "/admin/suppliers";

function hrefWith(values: SupplierFilterValues, change: Partial<SupplierFilterValues>) {
  const next = { ...values, ...change };
  const query = new URLSearchParams(Object.entries(next).filter(([, v]) => v)).toString();
  return query ? `${PATH}?${query}` : PATH;
}

const chipClass =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-cyan-edge bg-ice pr-2.5 pl-3 text-[13px] font-semibold text-primary transition-colors hover:border-accent lg:h-[30px]";

/**
 * Supplier filters, laid out like the catalogue's: a search box, then one button per filter that
 * opens a menu with its own search. Every choice is a link, so the page address always holds the
 * filters (and Export CSV uses the same ones).
 */
export function SupplierFilters({
  values,
  options,
  exportHref,
}: {
  values: SupplierFilterValues;
  options: SupplierFilterOptions;
  exportHref: string;
}) {
  const [menu, setMenu] = useState<MenuName | null>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (event: Event) => {
      if (!card.current?.contains(event.target as Node)) setMenu(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [menu]);

  const menuProps = (name: MenuName) => ({
    open: menu === name,
    onToggle: () => setMenu(menu === name ? null : name),
    onClose: () => setMenu(null),
    selected: values[name],
    hrefFor: (id: string) => hrefWith(values, { [name]: id }),
  });

  const labelIn = (list: ListingOption[], id: string) =>
    list.find((option) => option.id === id)?.label ?? id;
  const chips = (
    [
      ["q", values.q && `Search: “${values.q}”`],
      ["ingredient", values.ingredient && labelIn(options.ingredients, values.ingredient)],
      ["location", values.location && labelIn(options.locations, values.location)],
      ["type", values.type && labelIn(options.types, values.type)],
      [
        "certification",
        values.certification && labelIn(options.certifications, values.certification),
      ],
      ["rating", values.rating && `Rating: ${labelIn(options.ratings, values.rating)}`],
      ["status", values.status && labelIn(options.statuses, values.status)],
    ] as const
  ).filter(([, label]) => label);

  return (
    <div
      ref={card}
      role="group"
      aria-label="Filter suppliers"
      className="relative z-10 mt-6 rounded-2xl border border-crm-line bg-canvas p-3 shadow-float lg:px-4"
    >
      <form action={PATH} role="search" className="flex gap-2">
        {Object.entries(values).map(([name, value]) =>
          name !== "q" && value ? (
            <input key={name} type="hidden" name={name} value={value} />
          ) : null,
        )}
        <div className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-divider bg-crm-head px-3 focus-within:border-accent lg:h-[42px] lg:rounded-[10px]">
          <Icon name="search" strokeWidth={2} className="size-4 shrink-0 text-ink-subtle" />
          <input
            name="q"
            type="search"
            aria-label="Search suppliers"
            defaultValue={values.q}
            key={values.q}
            autoComplete="off"
            placeholder="Search name, contact person, email, phone or GSTIN"
            className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-subtle lg:text-[14.5px]"
          />
        </div>
        <button className="h-11 shrink-0 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover lg:h-[42px] lg:rounded-[10px]">
          Search
        </button>
      </form>

      <div className="mt-2.5 grid grid-cols-2 items-center gap-2 border-t border-hairline pt-2.5 md:grid-cols-3 lg:flex lg:flex-wrap lg:gap-2.5">
        <span className="order-1 col-span-full inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-ink-subtle uppercase lg:mr-1 lg:text-xs">
          <Icon name="filter" strokeWidth={2} className="size-3.5" />
          Filter by
        </span>
        <FilterMenu
          {...menuProps("ingredient")}
          label="Ingredient"
          plural="ingredients"
          allLabel="All ingredients"
          allLabelOnPhones="All"
          labelOnPhones
          popular={8}
          options={options.ingredients}
          selectedLabel={values.ingredient || undefined}
        />
        <FilterMenu
          {...menuProps("location")}
          label="Location"
          plural="locations"
          allLabel="All locations"
          allLabelOnPhones="All"
          labelOnPhones
          placeholder="Search cities, states, countries"
          popular={8}
          options={options.locations}
          selectedLabel={values.location || undefined}
        />
        <FilterMenu
          {...menuProps("type")}
          label="Type"
          plural="types"
          allLabel="All types"
          allLabelOnPhones="All"
          labelOnPhones
          options={options.types}
        />
        <FilterMenu
          {...menuProps("certification")}
          label="Certification"
          plural="certifications"
          allLabel="Any"
          labelOnPhones
          options={options.certifications}
          selectedLabel={values.certification || undefined}
        />
        <FilterMenu
          {...menuProps("rating")}
          label="Rating"
          plural="ratings"
          allLabel="Any"
          labelOnPhones
          options={options.ratings}
        />
        <FilterMenu
          {...menuProps("status")}
          label="Status"
          plural="statuses"
          allLabel="All"
          labelOnPhones
          options={options.statuses}
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-hairline pt-2.5 lg:gap-2.5">
        {chips.length > 0 ? (
          <ul aria-label="Filters in use" className="flex flex-wrap items-center gap-2 lg:gap-2.5">
            {chips.map(([name, label]) => (
              <li key={name}>
                <Link href={hrefWith(values, { [name]: "" })} className={chipClass}>
                  <span className="sr-only">Remove filter </span>
                  {label}
                  <Icon name="close" strokeWidth={2.4} className="size-2.5 text-teal" />
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={PATH}
                className="py-1 text-[13px] font-semibold text-teal-text underline hover:text-primary"
              >
                Clear all
              </Link>
            </li>
          </ul>
        ) : (
          <p className="text-[13px] text-ink-subtle">No filters in use.</p>
        )}
        <a
          href={exportHref}
          className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <Download className="size-4" aria-hidden="true" /> Export CSV
        </a>
      </div>
    </div>
  );
}
