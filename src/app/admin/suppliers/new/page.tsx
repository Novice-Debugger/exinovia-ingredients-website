import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AddSupplierForm } from "@/components/crm/add-supplier-form";
import { PageHeader } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { ingredientNames } from "@/lib/crm/supplier-documents";

export const metadata: Metadata = { title: "Add supplier" };

export default function NewSupplierPage() {
  return (
    <Suspense fallback={<div className="h-96 rounded-[14px] bg-canvas" />}>
      <NewSupplier />
    </Suspense>
  );
}

async function NewSupplier() {
  await connection();
  await requireUser();
  const names = await ingredientNames(await getDb());
  return (
    <>
      <PageHeader
        crumbs={[{ href: "/admin/suppliers", label: "Suppliers" }]}
        title="Add supplier or manufacturer"
        description="Add as many ingredients as they offer: type them, paste a list, or upload their document."
      />
      <AddSupplierForm names={names} />
    </>
  );
}
