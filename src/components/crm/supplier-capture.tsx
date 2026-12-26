import { createSupplierFromEmailAction } from "@/app/admin/email/actions";
import { supplierTypes } from "@/lib/admin/supplier-values";
import type { CrmEmail } from "@/lib/crm/emails";
import { CrmForm } from "./crm-form";
import { field } from "./ui";

/**
 * Capture as supplier / manufacturer: creates a supplier from an email's sender (or adds the email
 * to an existing one), with the products read from an attached price list.
 */
export function SupplierCapture({
  selected,
  categories,
  suppliers,
  defaultType = "manufacturer",
}: {
  selected: CrmEmail;
  categories: string[];
  suppliers: { id: string; name: string }[];
  defaultType?: string;
}) {
  const company = selected.reading.company;
  const priceList = selected.reading.priceList ?? [];
  return (
    <>
      <CrmForm
        action={createSupplierFromEmailAction}
        submitLabel="Create supplier"
        className="mt-3"
      >
        <input type="hidden" name="emailId" value={selected.id} />
        <div className="grid gap-2.5">
          <label>
            <span className={field.label}>Company name</span>
            <input name="name" defaultValue={company?.company ?? ""} className={field.input} />
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <label>
              <span className={field.label}>Type</span>
              <select name="type" defaultValue={defaultType} className={field.input}>
                {supplierTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={field.label}>City</span>
              <input name="city" defaultValue={company?.city ?? ""} className={field.input} />
            </label>
          </div>
          <input type="hidden" name="state" value={company?.state ?? ""} />
          <div className="grid grid-cols-2 gap-2.5">
            <label>
              <span className={field.label}>Contact person</span>
              <input
                name="contactName"
                defaultValue={company?.contact || selected.fromName}
                className={field.input}
              />
            </label>
            <label>
              <span className={field.label}>Phone</span>
              <input name="phone" defaultValue={company?.phone ?? ""} className={field.input} />
            </label>
          </div>
          <label>
            <span className={field.label}>Email</span>
            <input
              name="email"
              type="email"
              defaultValue={selected.fromEmail}
              className={field.input}
            />
          </label>
          <label>
            <span className={field.label}>GSTIN</span>
            <input name="gstin" defaultValue={company?.gstin ?? ""} className={field.input} />
          </label>
          <fieldset>
            <legend className={field.label}>Categories</legend>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <label
                  key={c}
                  className="flex items-center gap-1.5 rounded-full border border-crm-line px-2.5 py-1 text-xs"
                >
                  <input
                    type="checkbox"
                    name="category"
                    value={c}
                    className="size-3.5 accent-primary"
                  />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="rounded-[10px] border border-dashed border-crm-line p-3 text-xs text-crm-muted">
            {priceList.length ? (
              <>
                <p className="font-semibold text-ink">
                  Product list from attachments · {priceList.length} products
                </p>
                <ul className="mt-1 max-h-40 overflow-y-auto">
                  {priceList.slice(0, 30).map((p, i) => (
                    <li key={i}>
                      {p.name}
                      {p.cas ? ` · CAS ${p.cas}` : ""}
                      {p.price !== undefined ? ` · ₹ ${p.price}/${p.unit}` : ""}
                    </li>
                  ))}
                </ul>
                <label className="mt-2 flex items-center gap-2 text-[13px] text-ink">
                  <input
                    type="checkbox"
                    name="importPriceList"
                    value="yes"
                    defaultChecked
                    className="size-4 accent-primary"
                  />
                  Add these products to the supplier
                </label>
              </>
            ) : (
              "No price list in this email. An attached Excel or CSV list is read for products, CAS numbers and prices."
            )}
          </div>
        </div>
      </CrmForm>
      <CrmForm
        action={createSupplierFromEmailAction}
        submitLabel="Add to this supplier"
        tone="outline"
        small
        className="mt-3"
      >
        <input type="hidden" name="emailId" value={selected.id} />
        {priceList.length > 0 && <input type="hidden" name="importPriceList" value="yes" />}
        <label className="block">
          <span className={field.label}>Or add to an existing supplier</span>
          <select name="supplierId" required className={field.input} defaultValue="">
            <option value="" disabled>
              Choose a supplier
            </option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </CrmForm>
    </>
  );
}
