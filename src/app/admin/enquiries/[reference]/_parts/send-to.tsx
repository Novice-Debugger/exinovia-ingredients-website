import { supplierContactAction } from "@/app/admin/enquiries/actions";
import { CrmForm } from "@/components/crm/crm-form";
import { field } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { listContacts } from "@/lib/crm/contacts";
import type { SourcingSupplier } from "@/lib/crm/sourcing";

/**
 * "Send to": when a supplier has more than one contact, which of them gets this enquiry's price
 * request. Contacts copied on every request are always included.
 */
export async function SendTo({ reference, s }: { reference: string; s: SourcingSupplier }) {
  const contacts = (
    await listContacts(await getDb(), { kind: "supplier", id: s.supplierId })
  ).filter((c) => c.email);
  if (contacts.length < 2) return null;
  const copied = contacts.filter((c) => c.copyOnRfq).map((c) => c.email);
  return (
    <CrmForm action={supplierContactAction} submitLabel="Save" small inline tone="outline">
      <input type="hidden" name="reference" value={reference} />
      <input type="hidden" name="supplierId" value={s.supplierId} />
      <label className="min-w-0 flex-1">
        <span className={field.label}>Send the price request to</span>
        <select name="contactId" defaultValue={s.contactId ?? ""} className={field.input}>
          <option value="">Main contact (as on the profile)</option>
          {contacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name ? `${c.name} · ${c.email}` : c.email}
              {c.isPrimary ? " (main)" : ""}
            </option>
          ))}
        </select>
      </label>
      {copied.length > 0 && (
        <p className="basis-full text-xs text-crm-muted">Always copied: {copied.join(", ")}</p>
      )}
    </CrmForm>
  );
}
