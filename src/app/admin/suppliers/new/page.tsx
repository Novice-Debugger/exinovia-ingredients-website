import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { createSupplierAction } from "@/app/admin/suppliers/actions";
import { ActionForm } from "@/components/admin/action-form";
import { SupplierFields } from "@/components/admin/supplier-fields";
import { requireUser } from "@/lib/admin/session";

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
  return (
    <div className="max-w-3xl">
      <Link href="/admin/suppliers" className="text-sm font-semibold text-primary hover:underline">
        ← All suppliers
      </Link>
      <h1 className="mt-2 font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
        Add a supplier
      </h1>
      <p className="mt-1 text-sm text-crm-muted">
        Only the name is needed now. You add the ingredients they offer on the next page.
      </p>
      <ActionForm
        action={createSupplierAction}
        submitLabel="Add supplier"
        pendingLabel="Adding…"
        reset="never"
        className="mt-6 rounded-[14px] border border-crm-line bg-canvas p-6"
      >
        <SupplierFields />
      </ActionForm>
    </div>
  );
}
