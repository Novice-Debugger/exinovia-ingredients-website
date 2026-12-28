import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { loadDraft } from "@/lib/crm/catalogue-draft";
import { IngredientForm } from "../../_parts/ingredient-form";

export const metadata: Metadata = { title: "Add ingredient" };

export default async function NewIngredientPage() {
  await requireUser();
  const { model } = await loadDraft(await getDb());
  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <PageHeader
        title="Add ingredient"
        description="Saved as a draft. It appears on the website after “Make it live on website”."
        crumbs={[{ href: "/admin/catalogue", label: "Website catalogue" }]}
      />
      <Card as="div" className="p-5">
        <IngredientForm model={model} />
      </Card>
    </div>
  );
}
