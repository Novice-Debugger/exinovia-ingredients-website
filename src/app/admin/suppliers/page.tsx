import { Plus, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SupplierFilters, type SupplierFilterOptions } from "@/components/admin/supplier-filters";
import { SupplierTable, type SupplierRow } from "@/components/admin/supplier-table";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { ingredientName, supplierFilterFromParams } from "@/lib/admin/supplier-query";
import {
  certificationOptions,
  formatKg,
  formatMoney,
  labelOf,
  supplierStatuses,
  supplierTypes,
} from "@/lib/admin/supplier-values";
import {
  countSuppliers,
  listSuppliers,
  supplierEmails,
  supplierFacets,
  type SupplierFacets,
} from "@/lib/admin/suppliers";

export const metadata: Metadata = { title: "Suppliers" };

export default function SuppliersPage({ searchParams }: PageProps<"/admin/suppliers">) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
            Suppliers
          </h1>
          <p className="mt-1 text-sm text-crm-muted">
            Suppliers and manufacturers, and the ingredients each one offers. Internal only.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/suppliers/duplicates"
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-crm-line bg-canvas px-4 text-sm font-semibold text-primary hover:border-primary"
          >
            Possible duplicates
          </Link>
          <Link
            href="/admin/suppliers/import"
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-crm-line bg-canvas px-4 text-sm font-semibold text-primary hover:border-primary"
          >
            <Upload className="size-4" aria-hidden="true" /> Import spreadsheet
          </Link>
          <Link
            href="/admin/suppliers/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            <Plus className="size-4" aria-hidden="true" /> Add supplier
          </Link>
        </div>
      </div>
      <Suspense fallback={<Skeleton className="mt-6 h-96 w-full rounded-[14px]" />}>
        <SupplierList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SupplierList({
  searchParams,
}: {
  searchParams: PageProps<"/admin/suppliers">["searchParams"];
}) {
  await connection();
  await requireUser();
  const params = await searchParams;
  const { filter, values, queryString } = supplierFilterFromParams(params);
  const db = await getDb();
  const [suppliers, total, facets] = await Promise.all([
    listSuppliers(db, filter),
    countSuppliers(db),
    supplierFacets(db),
  ]);
  const options = filterOptions(facets);
  const showOffers = Boolean(filter.ingredient);

  const rows: SupplierRow[] = suppliers.map((s) => ({
    id: s.id,
    name: s.name,
    typeLabel: labelOf(supplierTypes, s.type),
    status: s.status,
    statusLabel: labelOf(supplierStatuses, s.status),
    place: [s.city, s.state, s.country !== "India" ? s.country : ""].filter(Boolean).join(", "),
    contactName: s.contactName,
    email: s.email,
    phone: s.phone,
    emails: supplierEmails(s),
    certifications: s.certifications,
    rating: s.rating,
    ingredientCount: s.ingredientCount,
    preview: s.preview,
    offers: showOffers
      ? s.matches.map((m) => ({
          name: m.name,
          grade: m.grade,
          price: formatMoney(m.price, m.currency, m.priceUnit),
          moq: formatKg(m.moqKg),
          lead:
            m.leadTimeDays === undefined
              ? ""
              : `${m.leadTimeDays} day${m.leadTimeDays === 1 ? "" : "s"}`,
        }))
      : undefined,
  }));

  return (
    <>
      {params.deleted === "1" && (
        <p
          role="status"
          className="mt-6 rounded-[10px] border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
        >
          Supplier deleted.
        </p>
      )}

      <SupplierFilters
        values={values}
        options={options}
        exportHref={`/api/admin/suppliers/export${queryString ? `?${queryString}` : ""}`}
      />

      {filter.ingredient && (
        <p className="mt-4 text-sm text-crm-muted">
          {filter.ingredient.slug ? (
            <>
              Showing suppliers of <strong className="text-ink">{filter.ingredient.name}</strong>{" "}
              (catalogue ingredient, including its other names), cheapest offer first within each
              supplier.
            </>
          ) : (
            <>
              <strong className="text-ink">{filter.ingredient.name}</strong> is not in the
              catalogue, so this shows offers whose name contains it.
            </>
          )}
        </p>
      )}

      {total === 0 ? (
        <div className="mt-6 rounded-[14px] border border-crm-line bg-canvas p-8 text-center">
          <p className="font-semibold text-ink">No suppliers yet.</p>
          <p className="mt-1 text-sm text-crm-muted">
            <Link
              href="/admin/suppliers/import"
              className="font-semibold text-primary hover:underline"
            >
              Import your spreadsheet
            </Link>{" "}
            or{" "}
            <Link
              href="/admin/suppliers/new"
              className="font-semibold text-primary hover:underline"
            >
              add a supplier
            </Link>
            .
          </p>
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-6 rounded-[14px] border border-crm-line bg-canvas p-8 text-center text-crm-muted">
          No suppliers match these filters.
        </p>
      ) : (
        <>
          <p className="mt-6 text-sm font-semibold text-ink">
            {rows.length === total
              ? `${total} supplier${total === 1 ? "" : "s"}`
              : `${rows.length} of ${total} suppliers`}
          </p>
          <SupplierTable rows={rows} showOffers={showOffers} ingredient={values.ingredient} />
        </>
      )}
    </>
  );
}

/** Menu options with how many suppliers have each; values nobody has yet are left out. */
function filterOptions(facets: SupplierFacets): SupplierFilterOptions {
  const inUse = (list: readonly { id: string; label: string }[], counts: Record<string, number>) =>
    list.filter((o) => counts[o.id]).map((o) => ({ ...o, count: counts[o.id]! }));
  const ingredients = new Map<string, { id: string; label: string; count: number }>();
  for (const i of facets.ingredients) {
    const label = (i.slug && ingredientName(i.slug)) || i.name;
    const known = ingredients.get(label.toLowerCase());
    if (known) known.count += i.count;
    else ingredients.set(label.toLowerCase(), { id: label, label, count: i.count });
  }
  const certifications: string[] = [
    ...certificationOptions,
    ...Object.keys(facets.certifications).filter(
      (c) => !(certificationOptions as readonly string[]).includes(c),
    ),
  ];
  const rated = (n: number) =>
    Object.entries(facets.ratings).reduce(
      (sum, [r, count]) => sum + (Number(r) >= n ? count : 0),
      0,
    );
  return {
    ingredients: [...ingredients.values()].sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label),
    ),
    locations: facets.locations.map((l) => ({ id: l.label, label: l.label, count: l.count })),
    types: inUse(supplierTypes, facets.types),
    certifications: inUse(
      certifications.map((c) => ({ id: c, label: c })),
      facets.certifications,
    ).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
    ratings: [5, 4, 3, 2, 1]
      .map((n) => ({ id: String(n), label: n === 5 ? "5 only" : `${n} or more`, count: rated(n) }))
      .filter((o) => o.count > 0),
    statuses: inUse(supplierStatuses, facets.statuses),
  };
}
