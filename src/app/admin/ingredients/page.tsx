import type { Metadata } from "next";
import Link from "next/link";
import {
  btn,
  Card,
  CardHeader,
  Chip,
  EmptyState,
  field,
  PageHeader,
  table,
} from "@/components/crm/ui";
import { IngredientSupplierForm } from "@/components/crm/ingredient-supplier-form";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { formatMoney } from "@/lib/admin/supplier-values";
import { catalogueIngredients } from "@/lib/crm/catalog";
import { shortDate } from "@/lib/crm/dates";
import { ingredientOffers, listIngredients, type IngredientFilter } from "@/lib/crm/ingredients";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ingredients" };

const PAGE = 50;
const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export default async function IngredientsPage({ searchParams }: PageProps<"/admin/ingredients">) {
  await requireUser();
  const params = await searchParams;
  const catalogue = catalogueIngredients();
  const categories = [...new Map(catalogue.map((c) => [c.categoryId, c.categoryLabel]))].sort(
    (a, b) => a[1].localeCompare(b[1]),
  );
  const listing = one(params.listing);
  const filter: IngredientFilter = {
    query: one(params.q)?.slice(0, 120),
    category: categories.some(([id]) => id === one(params.category))
      ? one(params.category)
      : undefined,
    listing: listing === "website" || listing === "unlisted" ? listing : undefined,
    withSuppliers: one(params.suppliers) === "1",
  };
  const page = Math.max(1, Math.min(500, Number(one(params.page)) || 1));
  const key = one(params.key)?.slice(0, 200);

  const db = await getDb();
  const rows = await listIngredients(db, catalogue, filter);
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);
  const selected = key ? rows.find((r) => r.key === key) : undefined;
  const offers = selected ? await ingredientOffers(db, selected.key) : [];

  const href = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      const value = one(v);
      if (value) next.set(k, value);
    }
    for (const [k, v] of Object.entries(changes)) {
      if (v === undefined) next.delete(k);
      else next.set(k, v);
    }
    const q = next.toString();
    return `/admin/ingredients${q ? `?${q}` : ""}`;
  };
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Ingredients"
        description="Every ingredient on the website, plus ingredients suppliers offer that are not listed yet."
      />

      <Card as="div" className="p-4">
        <form method="get" action="/admin/ingredients" className="flex flex-wrap items-end gap-3">
          <label className="min-w-52 flex-[2_1_220px]">
            <span className={field.label}>Search</span>
            <input
              name="q"
              defaultValue={filter.query}
              className={field.input}
              placeholder="Name, CAS, INCI or other name"
            />
          </label>
          <label className="min-w-44 flex-1">
            <span className={field.label}>Category</span>
            <select name="category" defaultValue={filter.category ?? ""} className={field.input}>
              <option value="">All categories</option>
              {categories.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-40 flex-1">
            <span className={field.label}>Listing</span>
            <select name="listing" defaultValue={filter.listing ?? ""} className={field.input}>
              <option value="">All</option>
              <option value="website">On the website</option>
              <option value="unlisted">Not on the website</option>
            </select>
          </label>
          <label className="flex h-[42px] items-center gap-2 text-[13px] text-crm-body">
            <input
              type="checkbox"
              name="suppliers"
              value="1"
              defaultChecked={filter.withSuppliers}
              className="size-4"
            />
            With suppliers only
          </label>
          <button type="submit" className={cn(btn.base, btn.primary)}>
            Apply
          </button>
          <Link href="/admin/ingredients" className={cn(btn.base, btn.quiet)}>
            Clear
          </Link>
        </form>
      </Card>

      <div className="grid items-start gap-5 crm:grid-cols-[minmax(0,1fr)_380px]">
        <Card aria-labelledby="ingredient-list">
          <CardHeader
            id="ingredient-list"
            title={`${rows.length} ingredient${rows.length === 1 ? "" : "s"}`}
          />
          {shown.length === 0 ? (
            <EmptyState title="No ingredients match">
              Try a shorter search or clear the filters.
            </EmptyState>
          ) : (
            <div className={table.wrap}>
              <table className={table.table}>
                <thead>
                  <tr className={table.headRow}>
                    <th className={table.th}>Ingredient</th>
                    <th className={table.th}>Category</th>
                    <th className={cn(table.th, "text-right")}>Suppliers</th>
                    <th className={table.th}>Lowest listed</th>
                    <th className={cn(table.th, "text-right")}>Enquiries</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr
                      key={r.key}
                      className={cn(table.row, r.key === key && "bg-crm-blue-soft/60")}
                    >
                      <td className={table.td}>
                        <Link
                          href={href({ key: r.key })}
                          className="font-semibold text-primary hover:underline"
                          scroll={false}
                        >
                          {r.name}
                        </Link>
                        {r.cas && (
                          <span className="block font-mono text-xs text-crm-muted">
                            CAS {r.cas}
                          </span>
                        )}
                      </td>
                      <td className={table.td}>
                        {r.onWebsite ? (
                          r.categoryLabel
                        ) : (
                          <Chip tone="amber">Not on the website</Chip>
                        )}
                      </td>
                      <td className={cn(table.td, "text-right")}>
                        {r.suppliers || <span className="text-crm-muted">0</span>}
                      </td>
                      <td className={table.td}>
                        {r.lowestPrice ? (
                          formatMoney(
                            r.lowestPrice.price,
                            r.lowestPrice.currency,
                            r.lowestPrice.unit,
                          )
                        ) : (
                          <span className="text-crm-muted">–</span>
                        )}
                      </td>
                      <td className={cn(table.td, "text-right")}>
                        {r.enquiries || <span className="text-crm-muted">0</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pages > 1 && (
            <nav
              aria-label="Pages"
              className="flex items-center justify-between border-t border-crm-row px-[18px] py-3 text-[13px]"
            >
              <span className="text-crm-muted">
                Page {page} of {pages}
              </span>
              <span className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={href({ page: String(page - 1) })}
                    className={cn(btn.base, btn.outline, btn.small)}
                  >
                    Previous
                  </Link>
                )}
                {page < pages && (
                  <Link
                    href={href({ page: String(page + 1) })}
                    className={cn(btn.base, btn.outline, btn.small)}
                  >
                    Next
                  </Link>
                )}
              </span>
            </nav>
          )}
        </Card>

        <Card aria-labelledby="ingredient-offers" className="crm:sticky crm:top-24">
          {selected ? (
            <>
              <CardHeader
                id="ingredient-offers"
                title={selected.name}
                action={
                  <Link
                    href={href({ key: undefined })}
                    className={cn(btn.base, btn.quiet, btn.small)}
                    scroll={false}
                  >
                    Close
                  </Link>
                }
                className="pb-1"
              />
              <p className="px-[18px] pb-3 text-[13px] text-crm-muted">
                {selected.onWebsite ? (
                  <>
                    {selected.categoryLabel} ·{" "}
                    <Link
                      href={`/products/${selected.slug}`}
                      className="text-primary hover:underline"
                    >
                      View on the website
                    </Link>
                  </>
                ) : (
                  "Offered by suppliers, not yet on the website."
                )}
              </p>
              {offers.length === 0 ? (
                <p className="border-t border-crm-row px-[18px] py-4 text-sm text-crm-muted">
                  No supplier lists this yet.
                </p>
              ) : (
                <ul className="border-t border-crm-row">
                  {offers.map((o) => (
                    <li
                      key={o.supplierId}
                      className="border-b border-crm-row px-[18px] py-3 last:border-b-0"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/admin/suppliers/${o.supplierId}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          {o.supplierName}
                        </Link>
                        {o.status !== "active" && <Chip tone="grey">{o.status}</Chip>}
                      </div>
                      <p className="text-[13px] text-crm-body">
                        {o.price !== undefined
                          ? formatMoney(o.price, o.currency, o.unit)
                          : "No price listed"}
                        {o.moqKg !== undefined ? ` · MOQ ${o.moqKg} kg` : ""}
                        {o.leadDays !== undefined ? ` · ${o.leadDays} d` : ""}
                      </p>
                      <p className="text-xs text-crm-muted">
                        {[o.city, o.grade].filter(Boolean).join(" · ")}
                        {o.city || o.grade ? " · " : ""}updated{" "}
                        {shortDate(o.updatedAt.toISOString().slice(0, 10))}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <details
                className="border-t border-crm-row px-[18px] py-3"
                open={offers.length === 0}
              >
                <summary className="cursor-pointer text-[13px] font-bold text-primary">
                  Add a supplier for {selected.name}
                </summary>
                <p className="mt-1 text-xs text-crm-muted">
                  If they are probably a supplier already here, you are asked before anything is
                  saved.
                </p>
                <IngredientSupplierForm key={selected.key} ingredient={selected.name} />
              </details>
            </>
          ) : (
            <EmptyState title="Choose an ingredient">
              See every supplier&apos;s price, minimum order and lead time.
            </EmptyState>
          )}
        </Card>
      </div>
    </div>
  );
}
