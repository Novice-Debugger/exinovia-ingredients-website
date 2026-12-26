import { Download, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  btn,
  ButtonLink,
  Card,
  Chip,
  EmptyState,
  field,
  PageHeader,
  table,
} from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import {
  customerDisplayName,
  customerTypeLabel,
  isCustomerType,
  linkUnlinkedEnquiries,
  listCustomers,
} from "@/lib/crm/customers";
import { dateTime } from "@/lib/crm/dates";
import { formatInr } from "@/lib/crm/quotation-math";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };

const PAGE = 50;

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  const user = await requireUser();
  const params = await searchParams;
  const type = isCustomerType(params.type) ? params.type : undefined;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const page = Math.max(1, Number(params.page) || 1);
  const db = await getDb();
  await linkUnlinkedEnquiries(db, user.name);
  const { rows, total, counts } = await listCustomers(db, {
    type,
    query: q || undefined,
    limit: PAGE,
    offset: (page - 1) * PAGE,
  });
  const link = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = { type, q: q || undefined, ...changes };
    for (const [k, v] of Object.entries(merged)) if (v) next.set(k, v);
    return `/admin/customers${next.size ? `?${next}` : ""}`;
  };
  // The export follows the list's type and search.
  const exportQuery = new URLSearchParams();
  if (type) exportQuery.set("type", type);
  if (q) exportQuery.set("q", q);
  const exportHref = `/api/admin/customers/export${exportQuery.size ? `?${exportQuery}` : ""}`;
  return (
    <>
      <PageHeader
        title="Customers"
        description="Buyers and referral partners, with every enquiry and email."
        actions={
          <>
            <ButtonLink href="/admin/customers/duplicates" tone="outline">
              Possible duplicates
            </ButtonLink>
            <ButtonLink href="/admin/customers/import" tone="outline">
              <Upload className="size-4" aria-hidden="true" /> Import spreadsheet
            </ButtonLink>
            <a href={exportHref} className={cn(btn.base, btn.outline)} download>
              <Download className="size-4" aria-hidden="true" /> Export CSV
            </a>
            <ButtonLink href="/admin/customers/new" tone="primary">
              + New customer
            </ButtonLink>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            [undefined, `All · ${counts.buyer + counts.referral_partner}`],
            ["buyer", `Buyers · ${counts.buyer}`],
            ["referral_partner", `Referral partners · ${counts.referral_partner}`],
          ] as const
        ).map(([t, label]) => (
          <Link
            key={label}
            href={link({ type: t, page: undefined })}
            aria-current={type === t ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-[13px] font-semibold hover:no-underline",
              type === t
                ? "border-crm-navy bg-crm-navy text-white"
                : "border-crm-line bg-canvas text-crm-body",
            )}
          >
            {label}
          </Link>
        ))}
        <form action="/admin/customers" role="search" className="ml-auto flex min-w-[240px] gap-2">
          {type && <input type="hidden" name="type" value={type} />}
          <label htmlFor="customer-search" className="sr-only">
            Search customers
          </label>
          <input
            id="customer-search"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Name, company, email, phone, city"
            className={field.input}
          />
        </form>
      </div>
      <Card>
        {rows.length === 0 ? (
          <EmptyState title={q ? "No customers match" : "No customers yet"}>
            Customers are added when enquiries are registered.
          </EmptyState>
        ) : (
          <div className={table.wrap}>
            <table className={table.table}>
              <thead>
                <tr className={table.headRow}>
                  <th className={table.th}>Customer</th>
                  <th className={table.th}>Type</th>
                  <th className={table.th}>Contact</th>
                  <th className={table.th}>Enquiries</th>
                  <th className={table.th}>Won</th>
                  <th className={table.th}>Orders</th>
                  <th className={table.th}>Last enquiry</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className={table.row}>
                    <td className={table.td}>
                      <Link
                        href={`/admin/customers/${c.id}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {customerDisplayName(c)}
                      </Link>
                      {c.city && <span className="block text-xs text-crm-muted">{c.city}</span>}
                    </td>
                    <td className={table.td}>
                      <Chip tone={c.type === "referral_partner" ? "amber" : "blue"}>
                        {customerTypeLabel(c.type)}
                      </Chip>
                    </td>
                    <td className={cn(table.td, "text-crm-body")}>
                      {c.name && c.organisation ? <span className="block">{c.name}</span> : null}
                      <span className="block text-xs break-all text-crm-muted">
                        {c.email || c.phone || "–"}
                      </span>
                    </td>
                    <td className={table.td}>
                      {c.enquiries}
                      {c.open > 0 && (
                        <span className="text-xs text-crm-muted"> · {c.open} open</span>
                      )}
                    </td>
                    <td className={table.td}>{c.won}</td>
                    <td className={table.td}>{c.orderValue ? formatInr(c.orderValue) : "–"}</td>
                    <td className={cn(table.td, "text-crm-muted")}>
                      {c.lastEnquiryAt ? dateTime(c.lastEnquiryAt) : "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {total > PAGE && (
        <nav aria-label="Pages" className="flex items-center gap-3 text-sm">
          {page > 1 && <Link href={link({ page: String(page - 1) })}>← Previous</Link>}
          <span className="text-crm-muted">
            Page {page} of {Math.ceil(total / PAGE)}
          </span>
          {page * PAGE < total && <Link href={link({ page: String(page + 1) })}>Next →</Link>}
        </nav>
      )}
    </>
  );
}
