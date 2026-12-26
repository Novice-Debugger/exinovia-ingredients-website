import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DuplicatesList } from "@/components/crm/duplicates-list";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Possible duplicate customers" };

export default async function DuplicateCustomersPage() {
  await requireUser();
  await connection();
  return (
    <div className="max-w-4xl">
      <Link href="/admin/customers" className="text-sm font-semibold text-primary hover:underline">
        ← All customers
      </Link>
      <h1 className="mt-2 font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
        Possible duplicate customers
      </h1>
      <p className="mt-1 text-sm text-crm-muted">
        Pairs that share an email, GSTIN, company email domain, phone or a similar name. Nothing is
        merged on its own. Merging moves the other record’s contacts, enquiries (each still linked
        to the person who sent it) and emails to the one you keep, fills in its blank details, and
        removes the other.
      </p>
      <Suspense fallback={<Skeleton className="mt-5 h-72 w-full rounded-[14px]" />}>
        <DuplicatesList kind="customer" />
      </Suspense>
    </div>
  );
}
