import { addContactAction } from "@/app/admin/contacts/actions";
import { getDb } from "@/lib/admin/db";
import { companyForEmail, contactByEmail } from "@/lib/crm/contacts";
import { cn } from "@/lib/utils";
import { ActionButton } from "./crm-form";
import { btn } from "./ui";

/**
 * A person not yet in the CRM, writing from the email domain of a supplier or buyer already here:
 * asks whether to add them as that company's contact. Nothing is added without the click.
 */
export async function KnownCompanyBanner({ address, name }: { address?: string; name: string }) {
  if (!address) return null;
  const db = await getDb();
  const [asSupplier, asCustomer] = await Promise.all([
    contactByEmail(db, address, "supplier"),
    contactByEmail(db, address, "customer"),
  ]);
  if (asSupplier || asCustomer) return null;
  const [supplier, buyer] = await Promise.all([
    companyForEmail(db, "supplier", address),
    companyForEmail(db, "customer", address, "buyer"),
  ]);
  const offers = [
    supplier && { kind: "supplier" as const, ...supplier, label: "supplier" },
    buyer && { kind: "customer" as const, ...buyer, label: "buyer" },
  ].filter(Boolean) as {
    kind: "supplier" | "customer";
    id: string;
    name: string;
    domain: string;
    label: string;
  }[];
  if (offers.length === 0) return null;
  return (
    <div
      role="note"
      className="mt-2 rounded-[10px] border border-crm-amber-edge/50 bg-crm-amber-soft px-3 py-2.5 text-[13px] text-ink"
    >
      <p>
        <b>{address}</b> is not in the CRM yet, but <b>{offers[0]!.domain}</b> belongs to{" "}
        {offers.map((o, i) => (
          <span key={o.kind}>
            {i > 0 && " and to "}
            the {o.label} <b>{o.name}</b>
          </span>
        ))}
        . Add them as a contact?
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {offers.map((o) => (
          <ActionButton
            key={o.kind}
            action={addContactAction}
            fields={{
              kind: o.kind,
              ownerId: o.id,
              name,
              email: address,
              phone: "",
              designation: "",
            }}
            pendingLabel="Adding…"
            className={cn(btn.base, btn.outline, btn.small)}
          >
            Add as a contact of {o.name}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}
