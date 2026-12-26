import { Mail, Phone, UserRound } from "lucide-react";
import {
  addContactAction,
  removeContactAction,
  setPrimaryContactAction,
  updateContactAction,
} from "@/app/admin/contacts/actions";
import { getDb } from "@/lib/admin/db";
import {
  enquiryPeopleNotInContacts,
  listContacts,
  type Contact,
  type OwnerKind,
} from "@/lib/crm/contacts";
import { cn } from "@/lib/utils";
import { ActionButton, CrmForm } from "./crm-form";
import { btn, Card, CardHeader, Chip, field } from "./ui";

/**
 * Contacts (POCs) of a supplier or customer: everyone at the company, one of them the main
 * contact. Each enquiry stays with the person who sent it; contacts are not mixed into each
 * other's enquiries.
 */
export async function ContactsCard({ kind, ownerId }: { kind: OwnerKind; ownerId: string }) {
  const db = await getDb();
  const [contacts, notYet] = await Promise.all([
    listContacts(db, { kind, id: ownerId }),
    kind === "customer" ? enquiryPeopleNotInContacts(db, ownerId) : Promise.resolve([]),
  ]);
  return (
    <Card aria-labelledby="contacts-heading">
      <CardHeader id="contacts-heading" title={`Contacts · ${contacts.length}`} />
      {contacts.length === 0 ? (
        <p className="px-[18px] pb-3 text-[13px] text-crm-muted">No contacts yet.</p>
      ) : (
        <ul className="divide-y divide-crm-row border-t border-crm-row">
          {contacts.map((c) => (
            <ContactRow key={c.id} contact={c} kind={kind} />
          ))}
        </ul>
      )}

      {notYet.length > 0 && (
        <div className="border-t border-crm-row px-[18px] py-3">
          <h3 className="text-[13px] font-bold text-ink">
            On this customer’s enquiries, not in contacts
          </h3>
          <p className="text-xs text-crm-muted">
            Add them only if they work here. Their enquiries stay linked to them either way.
          </p>
          <ul className="mt-2 space-y-1.5">
            {notYet.map((p) => (
              <li key={p.email} className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-medium text-ink">{p.name || p.email}</span>
                  {p.name && <span className="text-crm-muted"> · {p.email}</span>}
                  <span className="text-crm-muted">
                    {" "}
                    · {p.enquiries} {p.enquiries === 1 ? "enquiry" : "enquiries"}
                  </span>
                </span>
                <ActionButton
                  action={addContactAction}
                  fields={{
                    kind,
                    ownerId,
                    name: p.name,
                    email: p.email,
                    phone: p.phone,
                    designation: "",
                  }}
                  pendingLabel="Adding…"
                  className={cn(btn.base, btn.outline, btn.small)}
                >
                  Add as contact
                </ActionButton>
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="group border-t border-crm-row px-[18px] py-3">
        <summary className="cursor-pointer text-[13px] font-bold text-primary">
          Add a contact
        </summary>
        <CrmForm
          action={addContactAction}
          submitLabel="Add contact"
          small
          resetOnSuccess
          className="mt-3"
        >
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="ownerId" value={ownerId} />
          <ContactFields kind={kind} />
        </CrmForm>
      </details>
    </Card>
  );
}

function ContactRow({ contact: c, kind }: { contact: Contact; kind: OwnerKind }) {
  return (
    <li className="px-[18px] py-3">
      <div className="flex items-start gap-2.5">
        <UserRound aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-crm-muted" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 text-[13.5px]">
            <b className="text-ink">{c.name || c.email || c.phone}</b>
            {c.designation && <span className="text-crm-muted">· {c.designation}</span>}
            {c.isPrimary && <Chip tone="blue">Main contact</Chip>}
            {kind === "supplier" && c.copyOnRfq && !c.isPrimary && (
              <Chip tone="teal">Copied on price requests</Chip>
            )}
          </p>
          <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-crm-muted">
            {c.email && (
              <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 break-all">
                <Mail aria-hidden="true" className="size-3" />
                {c.email}
              </a>
            )}
            {c.phone && (
              <a
                href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex items-center gap-1"
              >
                <Phone aria-hidden="true" className="size-3" />
                {c.phone}
              </a>
            )}
          </p>
        </div>
      </div>
      <details className="mt-1.5 pl-[26px]">
        <summary className="cursor-pointer text-xs font-semibold text-primary">Edit</summary>
        <CrmForm action={updateContactAction} submitLabel="Save contact" small className="mt-2">
          <input type="hidden" name="contactId" value={c.id} />
          <ContactFields kind={kind} contact={c} />
        </CrmForm>
        <div className="mt-2 flex flex-wrap gap-2">
          {!c.isPrimary && (
            <ActionButton
              action={setPrimaryContactAction}
              fields={{ contactId: c.id }}
              className={cn(btn.base, btn.outline, btn.small)}
            >
              Make main contact
            </ActionButton>
          )}
          <ActionButton
            action={removeContactAction}
            fields={{ contactId: c.id }}
            className={cn(btn.base, btn.danger, btn.small)}
          >
            Remove
          </ActionButton>
        </div>
      </details>
    </li>
  );
}

function ContactFields({ kind, contact }: { kind: OwnerKind; contact?: Contact }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      <label>
        <span className={field.label}>Name</span>
        <input name="name" maxLength={200} defaultValue={contact?.name} className={field.input} />
      </label>
      <label>
        <span className={field.label}>Designation</span>
        <input
          name="designation"
          maxLength={120}
          defaultValue={contact?.designation}
          className={field.input}
        />
      </label>
      <label>
        <span className={field.label}>Email</span>
        <input
          name="email"
          type="email"
          maxLength={200}
          defaultValue={contact?.email}
          className={field.input}
        />
      </label>
      <label>
        <span className={field.label}>Phone</span>
        <input
          name="phone"
          type="tel"
          maxLength={60}
          defaultValue={contact?.phone}
          className={field.input}
        />
      </label>
      {kind === "supplier" && !contact?.isPrimary && (
        <label className="flex items-center gap-2 text-[13px] text-ink sm:col-span-2">
          <input
            type="checkbox"
            name="copyOnRfq"
            value="yes"
            defaultChecked={contact?.copyOnRfq}
            className="size-4 accent-primary"
          />
          Copy on every price request
        </label>
      )}
    </div>
  );
}
