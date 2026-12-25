import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { sendRfqAction } from "@/app/admin/rfqs/actions";
import { RfqForm } from "@/components/admin/rfq-form";
import { getDb } from "@/lib/admin/db";
import { rfqCompany } from "@/lib/admin/rfq-mail";
import { MAX_RFQ_RECIPIENTS, rfqSuppliers } from "@/lib/admin/rfqs";
import { requireUser } from "@/lib/admin/session";
import { catalogueIngredientNames } from "@/lib/admin/supplier-query";
import { labelOf, supplierStatuses } from "@/lib/admin/supplier-values";
import { freeTextIngredientNames } from "@/lib/admin/suppliers";

export const metadata: Metadata = { title: "Request quotation" };
/** Sending to many suppliers takes a while. */
export const maxDuration = 60;

export default function NewRfqPage({ searchParams }: PageProps<"/admin/rfqs/new">) {
  return (
    <Suspense fallback={<div className="h-96 rounded-[14px] bg-canvas" />}>
      <NewRfq searchParams={searchParams} />
    </Suspense>
  );
}

async function NewRfq({ searchParams }: Pick<PageProps<"/admin/rfqs/new">, "searchParams">) {
  await connection();
  const user = await requireUser();
  const params = await searchParams;
  const ids = [params.supplier ?? []].flat().slice(0, 500);
  const ingredient = String([params.ingredient ?? ""].flat()[0] ?? "").slice(0, 200);
  const db = await getDb();
  const [suppliers, freeText] = await Promise.all([
    rfqSuppliers(db, ids),
    freeTextIngredientNames(db),
  ]);

  return (
    <>
      <Link href="/admin/suppliers" className="text-sm font-semibold text-primary hover:underline">
        ← Suppliers
      </Link>
      <h1 className="mt-2 font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
        Request a quotation
      </h1>
      <p className="mt-1 max-w-3xl text-sm text-crm-muted">
        One email goes to each supplier, with a reference number. Replies arrive in the{" "}
        {rfqCompany.email} inbox; record each reply on the request&apos;s page to compare quotes.
      </p>
      {suppliers.length === 0 ? (
        <div className="mt-6 rounded-[14px] border border-crm-line bg-canvas p-8 text-center">
          <p className="font-semibold text-ink">No suppliers chosen.</p>
          <p className="mt-1 text-sm text-crm-muted">
            On the{" "}
            <Link href="/admin/suppliers" className="font-semibold text-primary hover:underline">
              Suppliers
            </Link>{" "}
            page, filter by ingredient, tick the suppliers to ask, then press Request quotation.
          </p>
        </div>
      ) : (
        <RfqForm
          action={sendRfqAction}
          suppliers={suppliers.map((s) => ({
            id: s.id,
            name: s.name,
            contactName: s.contactName,
            emails: s.emails,
            inactiveLabel: s.status === "active" ? undefined : labelOf(supplierStatuses, s.status),
          }))}
          ingredient={ingredient}
          ingredientNames={[...new Set([...catalogueIngredientNames(), ...freeText])]}
          sender={user.name}
          senderEmail={user.email}
          company={rfqCompany}
          maxRecipients={MAX_RFQ_RECIPIENTS}
        />
      )}
    </>
  );
}
