import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb } from "@/lib/admin/db";
import { listRfqs } from "@/lib/admin/rfqs";
import { requireUser } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Quotations" };

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export default function RfqsPage() {
  return (
    <>
      <h1 className="font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
        Requests for quotation
      </h1>
      <p className="mt-1 max-w-3xl text-sm text-crm-muted">
        To ask suppliers for a price, go to{" "}
        <Link href="/admin/suppliers" className="font-semibold text-primary hover:underline">
          Suppliers
        </Link>
        , filter by the ingredient, tick the suppliers and press Request quotation.
      </p>
      <Suspense fallback={<Skeleton className="mt-6 h-64 w-full rounded-[14px]" />}>
        <RfqList />
      </Suspense>
    </>
  );
}

async function RfqList() {
  await connection();
  await requireUser();
  const rfqs = await listRfqs(await getDb());
  if (rfqs.length === 0)
    return (
      <p className="mt-6 rounded-[14px] border border-crm-line bg-canvas p-8 text-center text-crm-muted">
        No requests sent yet.
      </p>
    );
  return (
    <div className="mt-6 overflow-x-auto rounded-[14px] border border-crm-line bg-canvas">
      <table className="w-full text-left text-sm">
        <thead className="bg-crm-head text-xs font-semibold tracking-wide text-crm-muted uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">
              Ingredient
            </th>
            <th scope="col" className="px-4 py-3">
              Reference
            </th>
            <th scope="col" className="px-4 py-3">
              Sent
            </th>
            <th scope="col" className="px-4 py-3">
              Suppliers
            </th>
            <th scope="col" className="px-4 py-3">
              Replies
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-crm-row">
          {rfqs.map((r) => {
            const unsent = r.counts.queued + r.counts.failed + r.counts.sending;
            return (
              <tr key={r.id} className="align-top">
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/rfqs/${r.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {r.ingredient.name}
                  </Link>
                  {r.grade && <span className="block text-xs text-crm-muted">{r.grade}</span>}
                  {r.status === "closed" && (
                    <span className="block text-xs text-ink-subtle">Closed</span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-ink">{r.ref}</td>
                <td className="px-4 py-3 text-ink">
                  {day.format(r.createdAt)}
                  {r.createdBy && (
                    <span className="block text-xs text-crm-muted">by {r.createdBy}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-ink">{r.counts.total}</td>
                <td className="px-4 py-3 text-ink">
                  <span className="font-semibold">{r.counts.quoted} quoted</span>
                  <span className="block text-xs text-crm-muted">
                    {r.counts.sent} awaiting · {r.counts.replied} replied · {r.counts.declined}{" "}
                    cannot supply
                    {unsent > 0 && <span className="text-danger"> · {unsent} not sent</span>}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
