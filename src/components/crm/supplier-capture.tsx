import { createSupplierFromEmailAction } from "@/app/admin/email/actions";
import { getDb } from "@/lib/admin/db";
import { emailDocuments, ingredientNames } from "@/lib/crm/supplier-documents";
import { IngredientCollector } from "./ingredient-collector";
import { supplierTypes } from "@/lib/admin/supplier-values";
import type { CrmEmail } from "@/lib/crm/emails";
import { CrmForm } from "./crm-form";
import { field } from "./ui";

/**
 * Capture as supplier / manufacturer: creates a supplier from an email's sender (or adds the email
 * to an existing one), with the products read from an attached price list.
 */
export async function SupplierCapture({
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
  const supplier = selected.reading.claude?.supplier;
  const db = await getDb();
  const [names, initial] = await Promise.all([ingredientNames(db), emailDocuments(db, selected)]);
  return (
    <>
      <CrmForm
        action={createSupplierFromEmailAction}
        submitLabel="Create supplier"
        className="mt-3"
        matchNoun="supplier"
      >
        <input type="hidden" name="emailId" value={selected.id} />
        <div className="grid gap-2.5">
          <label>
            <span className={field.label}>Company name</span>
            <input
              name="name"
              defaultValue={supplier?.company || company?.company || ""}
              className={field.input}
            />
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
              <input
                name="city"
                defaultValue={supplier?.city || company?.city || ""}
                className={field.input}
              />
            </label>
          </div>
          <input type="hidden" name="state" value={company?.state ?? ""} />
          <div className="grid grid-cols-2 gap-2.5">
            <label>
              <span className={field.label}>Contact person</span>
              <input
                name="contactName"
                defaultValue={supplier?.contact || company?.contact || selected.fromName}
                className={field.input}
              />
            </label>
            <label>
              <span className={field.label}>Phone</span>
              <input
                name="phone"
                defaultValue={supplier?.phone || company?.phone || ""}
                className={field.input}
              />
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
            <input
              name="gstin"
              defaultValue={supplier?.gstin || company?.gstin || ""}
              className={field.input}
            />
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
          <fieldset>
            <legend className={field.label}>Ingredients they offer · as many as needed</legend>
            <IngredientCollector
              names={names}
              initial={initial}
              compact
              note="Attachments in this email are read too. Claude lists every ingredient found, all ticked, for you to check and confirm."
            />
          </fieldset>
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
        <input
          type="hidden"
          name="ingredients"
          value={JSON.stringify(
            initial.flatMap((d) =>
              d.ingredients.map((i) => ({
                name: i.listedName && i.status === "duplicate" ? i.listedName : i.name,
                cas: i.cas,
                grade: i.grade,
                pack: i.pack,
              })),
            ),
          )}
        />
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
