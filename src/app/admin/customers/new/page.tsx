import type { Metadata } from "next";
import { CrmForm } from "@/components/crm/crm-form";
import { ButtonLink, Card, PageHeader } from "@/components/crm/ui";
import { requireUser } from "@/lib/admin/session";
import { saveCustomerAction } from "../actions";
import { CustomerFields } from "../fields";

export const metadata: Metadata = { title: "New customer" };

export default async function NewCustomerPage() {
  await requireUser();
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <PageHeader
        crumbs={[
          { href: "/admin/customers", label: "Customers" },
          { href: "/admin/customers/new", label: "New" },
        ]}
        title="New customer"
        description="Customers are also added automatically when an enquiry is registered."
      />
      <Card className="p-[18px]">
        <CrmForm
          action={saveCustomerAction}
          submitLabel="Add customer"
          matchNoun="customer"
          actions={
            <ButtonLink href="/admin/customers" tone="quiet">
              Cancel
            </ButtonLink>
          }
        >
          <CustomerFields />
        </CrmForm>
      </Card>
    </div>
  );
}
