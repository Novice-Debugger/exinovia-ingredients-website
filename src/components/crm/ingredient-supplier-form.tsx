"use client";

import { addSupplierForIngredientAction } from "@/app/admin/suppliers/actions";
import { currencies, priceUnits, supplierTypes } from "@/lib/admin/supplier-values";
import { CrmForm } from "./crm-form";
import { field } from "./ui";

/**
 * Ingredients → Add a supplier: name, contact, email, website, GSTIN, price and minimum order. A
 * supplier already here (same email, domain, GSTIN, phone or a similar name) is offered first.
 */
export function IngredientSupplierForm({ ingredient }: { ingredient: string }) {
  return (
    <CrmForm
      action={addSupplierForIngredientAction}
      submitLabel="Add supplier"
      small
      resetOnSuccess
      matchNoun="supplier"
      className="mt-3"
    >
      <input type="hidden" name="ingredient" value={ingredient} />
      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className={field.label}>Company name</span>
          <input name="name" required maxLength={200} className={field.input} />
        </label>
        <label>
          <span className={field.label}>Type</span>
          <select name="type" defaultValue="manufacturer" className={field.input}>
            {supplierTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={field.label}>Contact person</span>
          <input name="contactName" maxLength={200} className={field.input} />
        </label>
        <label>
          <span className={field.label}>Email</span>
          <input name="email" type="email" maxLength={200} className={field.input} />
        </label>
        <label>
          <span className={field.label}>Phone</span>
          <input name="phone" type="tel" maxLength={100} className={field.input} />
        </label>
        <label>
          <span className={field.label}>Website</span>
          <input name="website" maxLength={300} className={field.input} />
        </label>
        <label>
          <span className={field.label}>GSTIN</span>
          <input name="gstin" maxLength={20} className={`${field.input} uppercase`} />
        </label>
        <label>
          <span className={field.label}>Grade</span>
          <input name="grade" maxLength={120} className={field.input} />
        </label>
        <div>
          <span className={field.label} id="ing-price-label">
            Price
          </span>
          <div className="flex gap-1.5">
            <input
              name="price"
              inputMode="decimal"
              aria-labelledby="ing-price-label"
              className={`${field.input} min-w-0 flex-1`}
            />
            <select
              name="currency"
              aria-label="Currency"
              defaultValue="INR"
              className={`${field.input} w-[78px]`}
            >
              {currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              name="priceUnit"
              aria-label="Price per"
              defaultValue="kg"
              className={`${field.input} w-[100px]`}
            >
              {priceUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <label>
          <span className={field.label}>Minimum order (kg)</span>
          <input name="moqKg" inputMode="decimal" className={field.input} />
        </label>
      </div>
    </CrmForm>
  );
}
