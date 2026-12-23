import { Download, Plus, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SupplierTable, type SupplierRow } from "@/components/admin/supplier-table";
import { Skeleton } from "@/components/ui/skeleton";
import { controlStyles } from "@/components/ui/form-controls";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { catalogueIngredientNames, supplierFilterFromParams } from "@/lib/admin/supplier-query";
import {
  certificationOptions,
  formatKg,
  formatMoney,
  labelOf,
  supplierStatuses,
  supplierTypes,
} from "@/lib/admin/supplier-values";
import {
  certificationsInUse,
  countSuppliers,
  freeTextIngredientNames,
  listSuppliers,
  supplierEmails,
} from "@/lib/admin/suppliers";

export const metadata: Metadata = { title: "Suppliers" };

export default function SuppliersPage({ searchParams }: PageProps<"/admin/suppliers">) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Suppliers</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Suppliers and manufacturers, and the ingredients each one offers. Internal only.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/suppliers/import"
            className="inline-flex h-10 items-center gap-1.5 rounded-control border border-line bg-canvas px-4 text-sm font-semibold text-primary hover:border-primary"
          >
            <Upload className="size-4" aria-hidden="true" /> Import spreadsheet
          </Link>
          <Link
            href="/admin/suppliers/new"
            className="inline-flex h-10 items-center gap-1.5 rounded-control bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            <Plus className="size-4" aria-hidden="true" /> Add supplier
          </Link>
        </div>
      </div>
      <Suspense fallback={<Skeleton className="mt-6 h-96 w-full rounded-card" />}>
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
  const { filter, values, queryString, active } = supplierFilterFromParams(params);
  const db = await getDb();
  const [suppliers, total, freeText, certsInUse] = await Promise.all([
    listSuppliers(db, filter),
    countSuppliers(db),
    freeTextIngredientNames(db),
    certificationsInUse(db),
  ]);
  const certifications = [...new Set([...certificationOptions, ...certsInUse])];
  const ingredientNames = [...new Set([...catalogueIngredientNames(), ...freeText])];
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
          className="mt-6 rounded-control border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
        >
          Supplier deleted.
        </p>
      )}

      <form
        action="/admin/suppliers"
        className="mt-6 rounded-card border border-line bg-canvas p-4"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block lg:col-span-2">
            <span className="text-sm font-medium text-ink">Ingredient</span>
            <input
              name="ingredient"
              list="ingredient-names"
              defaultValue={values.ingredient}
              placeholder="e.g. Ashwagandha Extract"
              autoComplete="off"
              className={controlStyles(false, "mt-1 h-10 w-full")}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-ink">Search</span>
            <input
              name="q"
              defaultValue={values.q}
              placeholder="Name, contact, email, GSTIN"
              className={controlStyles(false, "mt-1 h-10 w-full")}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-ink">City, state or country</span>
            <input
              name="location"
              defaultValue={values.location}
              className={controlStyles(false, "mt-1 h-10 w-full")}
            />
          </label>
          <FilterSelect
            label="Type"
            name="type"
            value={values.type}
            options={[{ id: "", label: "All types" }, ...supplierTypes]}
          />
          <FilterSelect
            label="Certification"
            name="certification"
            value={values.certification}
            options={[
              { id: "", label: "Any" },
              ...certifications.map((c) => ({ id: c, label: c })),
            ]}
          />
          <FilterSelect
            label="Rating"
            name="rating"
            value={values.rating}
            options={[
              { id: "", label: "Any" },
              ...[5, 4, 3, 2].map((n) => ({
                id: String(n),
                label: n === 5 ? "5 only" : `${n} or more`,
              })),
            ]}
          />
          <FilterSelect
            label="Status"
            name="status"
            value={values.status}
            options={[{ id: "", label: "All" }, ...supplierStatuses]}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="h-10 rounded-control bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">
            Show suppliers
          </button>
          {active && (
            <Link
              href="/admin/suppliers"
              className="text-sm font-semibold text-primary hover:underline"
            >
              Clear filters
            </Link>
          )}
          <a
            href={`/api/admin/suppliers/export${queryString ? `?${queryString}` : ""}`}
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <Download className="size-4" aria-hidden="true" /> Export CSV
          </a>
        </div>
        <datalist id="ingredient-names">
          {ingredientNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </form>

      {filter.ingredient && (
        <p className="mt-4 text-sm text-ink-muted">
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
        <div className="mt-6 rounded-card border border-line bg-canvas p-8 text-center">
          <p className="font-semibold text-ink">No suppliers yet.</p>
          <p className="mt-1 text-sm text-ink-muted">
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
        <p className="mt-6 rounded-card border border-line bg-canvas p-8 text-center text-ink-muted">
          No suppliers match these filters.
        </p>
      ) : (
        <>
          <p className="mt-6 text-sm font-semibold text-ink">
            {rows.length === total
              ? `${total} supplier${total === 1 ? "" : "s"}`
              : `${rows.length} of ${total} suppliers`}
          </p>
          <SupplierTable rows={rows} showOffers={showOffers} />
        </>
      )}
    </>
  );
}

function FilterSelect({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value: string;
  options: readonly { id: string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      <select name={name} defaultValue={value} className={controlStyles(false, "mt-1 h-10 w-full")}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
