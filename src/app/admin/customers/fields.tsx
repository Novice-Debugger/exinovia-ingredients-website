import { field } from "@/components/crm/ui";
import { customerTypes, type CustomerRecord } from "@/lib/crm/customers";

/** The customer form fields (new and edit). */
export function CustomerFields({ customer }: { customer?: CustomerRecord }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label>
        <span className={field.label}>Type</span>
        <select name="type" defaultValue={customer?.type ?? "buyer"} className={field.input}>
          {customerTypes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className={field.label}>Company</span>
        <input name="organisation" defaultValue={customer?.organisation} className={field.input} />
      </label>
      <label>
        <span className={field.label}>Contact name</span>
        <input name="name" defaultValue={customer?.name} className={field.input} />
      </label>
      <label>
        <span className={field.label}>Email</span>
        <input name="email" type="email" defaultValue={customer?.email} className={field.input} />
      </label>
      <label>
        <span className={field.label}>Phone</span>
        <input name="phone" defaultValue={customer?.phone} className={field.input} />
      </label>
      <label>
        <span className={field.label}>City</span>
        <input name="city" defaultValue={customer?.city} className={field.input} />
      </label>
      <label>
        <span className={field.label}>GSTIN</span>
        <input name="gstin" defaultValue={customer?.gstin} className={field.input} />
      </label>
      <label className="sm:col-span-2">
        <span className={field.label}>Notes</span>
        <textarea name="notes" rows={3} defaultValue={customer?.notes} className={field.textarea} />
      </label>
    </div>
  );
}
