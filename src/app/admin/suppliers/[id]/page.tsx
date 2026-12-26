import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  deleteSupplierAction,
  removeIngredientAction,
  updateIngredientAction,
  updateSupplierAction,
} from "@/app/admin/suppliers/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AddIngredientForm } from "@/components/crm/add-ingredient-form";
import { ContactsCard } from "@/components/crm/contacts-card";
import { SupplierFields, TermsFields } from "@/components/admin/supplier-fields";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { catalogueIngredientNames, ingredientPageHref } from "@/lib/admin/supplier-query";
import {
  formatKg,
  formatMoney,
  labelOf,
  supplierStatuses,
  supplierTypes,
} from "@/lib/admin/supplier-values";
import { listRfqs } from "@/lib/admin/rfqs";
import { freeTextIngredientNames, getSupplier } from "@/lib/admin/suppliers";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Supplier" };

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export default function SupplierPage({ params, searchParams }: PageProps<"/admin/suppliers/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 rounded-[14px] bg-canvas" />}>
      <SupplierDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SupplierDetail({
  params,
  searchParams,
}: Pick<PageProps<"/admin/suppliers/[id]">, "params" | "searchParams">) {
  await connection();
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const db = await getDb();
  const [supplier, freeText, rfqs] = await Promise.all([
    getSupplier(db, id),
    freeTextIngredientNames(db),
    /^\d{1,18}$/.test(id) ? listRfqs(db, { supplierId: id, limit: 20 }) : [],
  ]);
  if (!supplier) notFound();
  const ingredientNames = [...new Set([...catalogueIngredientNames(), ...freeText])];

  return (
    <>
      <Link href="/admin/suppliers" className="text-sm font-semibold text-primary hover:underline">
        ← All suppliers
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
          {supplier.name}
        </h1>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-semibold",
            supplier.status === "active" && "bg-accent-soft text-accent-strong",
            supplier.status === "paused" && "bg-crm-head text-crm-muted",
            supplier.status === "blocked" && "bg-danger-soft text-danger",
          )}
        >
          {labelOf(supplierStatuses, supplier.status)}
        </span>
      </div>
      <p className="mt-1 text-sm text-crm-muted">
        {[labelOf(supplierTypes, supplier.type), supplier.city, supplier.state]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p className="mt-1 text-xs text-ink-subtle">
        Added {dateTime.format(supplier.createdAt)}
        {supplier.createdBy && ` by ${supplier.createdBy}`} · Last changed{" "}
        {dateTime.format(supplier.updatedAt)}
        {supplier.updatedBy && ` by ${supplier.updatedBy}`}
      </p>

      {query.merged === "1" && (
        <p
          role="status"
          className="mt-4 rounded-[10px] border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
        >
          {typeof query.products === "string" && Number(query.products) > 0
            ? `Added to this supplier, with ${Number(query.products)} ${Number(query.products) === 1 ? "ingredient" : "ingredients"}. Blank details were filled in; nothing saved was changed.`
            : "Added to this supplier. Blank details were filled in; nothing saved was changed."}
        </p>
      )}
      {(query.added === "1" || query.created === "1") && (
        <p
          role="status"
          className="mt-4 rounded-[10px] border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
        >
          {typeof query.products === "string" && Number(query.products) > 0
            ? `Supplier added with ${Number(query.products)} ${Number(query.products) === 1 ? "ingredient" : "ingredients"}.`
            : "Supplier added. Now add the ingredients they offer."}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <Link
          href={`/admin/rfqs/new?supplier=${supplier.id}`}
          className="inline-flex h-9 items-center rounded-[10px] bg-primary px-3 font-semibold text-white hover:bg-primary-hover"
        >
          Request quotation
        </Link>
        {rfqs.length > 0 && (
          <span className="text-crm-muted">
            Asked before:{" "}
            {rfqs.slice(0, 5).map((r, index) => (
              <span key={r.id}>
                {index > 0 && ", "}
                <Link
                  href={`/admin/rfqs/${r.id}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {r.ingredient.name}
                </Link>{" "}
                ({day.format(r.createdAt)})
              </span>
            ))}
            {rfqs.length > 5 && ` and ${rfqs.length - 5} more`}
          </span>
        )}
      </div>

      <div className="mt-8 max-w-3xl">
        <ContactsCard kind="supplier" ownerId={supplier.id} />
      </div>

      <section aria-labelledby="ingredients-title" className="mt-8">
        <h2 id="ingredients-title" className="text-lg font-bold text-ink">
          Ingredients offered ({supplier.ingredients.length})
        </h2>

        {supplier.ingredients.length > 0 && (
          <ul className="mt-3 divide-y divide-crm-row rounded-[14px] border border-crm-line bg-canvas">
            {supplier.ingredients.map((i) => {
              const href = ingredientPageHref(i.slug);
              return (
                <li key={i.id} className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">
                        {i.name}
                        {i.grade && (
                          <span className="font-normal text-crm-muted"> · {i.grade}</span>
                        )}
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-text hover:underline"
                          >
                            Catalogue <ExternalLink className="size-3" aria-hidden="true" />
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        ) : (
                          <span className="ml-2 text-xs font-normal text-ink-subtle">
                            Not in catalogue
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-sm text-crm-muted">
                        {[
                          formatMoney(i.price, i.currency, i.priceUnit) || "No price yet",
                          i.moqKg !== undefined && `MOQ ${formatKg(i.moqKg)}`,
                          i.leadTimeDays !== undefined &&
                            `${i.leadTimeDays} day${i.leadTimeDays === 1 ? "" : "s"} lead time`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {i.notes && <p className="mt-0.5 text-sm text-crm-muted">{i.notes}</p>}
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        Updated {dateTime.format(i.updatedAt)}
                      </p>
                    </div>
                    <ActionForm
                      action={removeIngredientAction}
                      submitLabel="Remove"
                      pendingLabel="Removing…"
                      tone="danger"
                      buttonClassName="mt-0 h-9"
                    >
                      <input type="hidden" name="supplierId" value={supplier.id} />
                      <input type="hidden" name="ingredientId" value={i.id} />
                    </ActionForm>
                  </div>
                  <details className="mt-2">
                    <summary className="w-fit cursor-pointer text-sm font-semibold text-primary">
                      Edit price and terms
                    </summary>
                    <ActionForm
                      action={updateIngredientAction}
                      submitLabel="Save"
                      reset="never"
                      className="mt-3"
                    >
                      <input type="hidden" name="supplierId" value={supplier.id} />
                      <input type="hidden" name="ingredientId" value={i.id} />
                      <TermsFields terms={i} />
                    </ActionForm>
                  </details>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 rounded-[14px] border border-crm-line bg-canvas p-5">
          <h3 className="font-bold text-ink">Add an ingredient</h3>
          <p className="mt-1 text-sm text-crm-muted">
            Pick a catalogue name from the suggestions to link it, or type any other name. If this
            supplier already lists it, or a nearly identical name, you are asked whether to update
            that entry.
          </p>
          <AddIngredientForm supplierId={supplier.id} />
          <datalist id="ingredient-names">
            {ingredientNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>
      </section>

      <section aria-labelledby="details-title" className="mt-10 max-w-3xl">
        <h2 id="details-title" className="text-lg font-bold text-ink">
          Details
        </h2>
        <ActionForm
          action={updateSupplierAction}
          submitLabel="Save details"
          reset="never"
          className="mt-3 rounded-[14px] border border-crm-line bg-canvas p-6"
        >
          <input type="hidden" name="id" value={supplier.id} />
          <SupplierFields supplier={supplier} />
        </ActionForm>
      </section>

      {user.role === "owner" && (
        <section
          aria-labelledby="delete-title"
          className="mt-10 max-w-3xl rounded-[14px] border border-danger/30 bg-canvas p-6"
        >
          <h2 id="delete-title" className="text-lg font-bold text-ink">
            Delete supplier
          </h2>
          <p className="mt-1 text-sm text-crm-muted">
            Removes the supplier and its {supplier.ingredients.length} ingredient offer
            {supplier.ingredients.length === 1 ? "" : "s"} for good. To stop using them but keep the
            record, set the status to “Do not use” instead.
          </p>
          <ActionForm
            action={deleteSupplierAction}
            submitLabel="Delete supplier"
            pendingLabel="Deleting…"
            tone="danger"
          >
            <input type="hidden" name="id" value={supplier.id} />
            <label className="mt-3 flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                name="confirm"
                value="yes"
                required
                className="size-4 accent-danger"
              />
              Yes, delete {supplier.name}
            </label>
          </ActionForm>
        </section>
      )}
    </>
  );
}
