import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/crm/ui";
import { requireUser } from "@/lib/admin/session";
import { CategoryForm } from "../../_parts/category-form";

export const metadata: Metadata = { title: "Add category" };

export default async function NewCategoryPage() {
  await requireUser();
  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <PageHeader
        title="Add category"
        description="Saved as a draft. It appears on the website after “Make it live on website”."
        crumbs={[{ href: "/admin/catalogue?tab=categories", label: "Website catalogue" }]}
      />
      <Card as="div" className="p-5">
        <CategoryForm />
      </Card>
    </div>
  );
}
