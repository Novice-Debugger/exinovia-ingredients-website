import type { Metadata } from "next";
import { createEnquiryAction } from "@/app/admin/enquiries/actions";
import { CrmForm } from "@/components/crm/crm-form";
import { ButtonLink, Card, field, PageHeader } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { teamMembers } from "@/lib/crm/enquiries";
import { sources } from "@/lib/crm/values";
import { ProductRows, TypeFields } from "./fields";

export const metadata: Metadata = { title: "New enquiry" };

export default async function NewEnquiryPage() {
  const user = await requireUser();
  const team = await teamMembers(await getDb());
  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <PageHeader
        crumbs={[
          { href: "/admin/enquiries", label: "Enquiries" },
          { href: "/admin/enquiries/new", label: "New" },
        ]}
        title="New enquiry"
        description="For enquiries that came by email, phone or WhatsApp. Website enquiries are registered automatically."
      />
      <Card className="p-[18px]">
        <CrmForm
          action={createEnquiryAction}
          submitLabel="Register enquiry"
          pendingLabel="Registering…"
          actions={
            <ButtonLink href="/admin/enquiries" tone="quiet">
              Cancel
            </ButtonLink>
          }
        >
          <div className="flex flex-col gap-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className={field.label}>Came in by</span>
                <select name="source" defaultValue="email" className={field.input}>
                  {sources
                    .filter((s) => s.id !== "website")
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                <span className={field.label}>Owner</span>
                <select name="owner" defaultValue={user.id} className={field.input}>
                  <option value="">Unassigned</option>
                  {team.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <TypeFields />

            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className={field.label}>Customer</legend>
              <label>
                <span className={field.label}>Contact name</span>
                <input name="name" autoComplete="off" className={field.input} />
              </label>
              <label>
                <span className={field.label}>Company</span>
                <input name="organisation" autoComplete="off" className={field.input} />
              </label>
              <label>
                <span className={field.label}>Email</span>
                <input name="email" type="email" autoComplete="off" className={field.input} />
              </label>
              <label>
                <span className={field.label}>Phone</span>
                <input name="phone" type="tel" autoComplete="off" className={field.input} />
              </label>
            </fieldset>

            <ProductRows />

            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className={field.label}>Deliver to</span>
                <input name="deliverTo" className={field.input} placeholder="City, state" />
              </label>
              <label>
                <span className={field.label}>Needed by</span>
                <input name="neededBy" className={field.input} placeholder="e.g. within 2 weeks" />
              </label>
            </div>

            <label>
              <span className={field.label}>Their message (optional)</span>
              <textarea
                name="message"
                rows={5}
                maxLength={4000}
                className={field.textarea}
                placeholder="Paste the email or note what was said"
              />
            </label>
          </div>
        </CrmForm>
      </Card>
    </div>
  );
}
