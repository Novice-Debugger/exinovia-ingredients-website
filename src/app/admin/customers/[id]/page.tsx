import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ActionButton, CrmForm } from "@/components/crm/crm-form";
import { ContactsCard } from "@/components/crm/contacts-card";
import { categoryChip } from "@/components/crm/email-view";
import {
  btn,
  Card,
  CardHeader,
  Chip,
  EmptyState,
  mono,
  PageHeader,
  StageChip,
  table,
} from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import {
  customerDisplayName,
  customerEnquiries,
  customerTypeLabel,
  getCustomer,
} from "@/lib/crm/customers";
import { dateTime } from "@/lib/crm/dates";
import { emailsForCustomer } from "@/lib/crm/emails";
import { formatInr } from "@/lib/crm/quotation-math";
import { isStage } from "@/lib/crm/values";
import { cn } from "@/lib/utils";
import { deleteCustomerAction, saveCustomerAction } from "../actions";
import { CustomerFields } from "../fields";

export async function generateMetadata({
  params,
}: PageProps<"/admin/customers/[id]">): Promise<Metadata> {
  await connection();
  const customer = await getCustomer(await getDb(), (await params).id);
  return { title: customer ? customerDisplayName(customer) : "Customer" };
}

export default async function CustomerPage({
  params,
  searchParams,
}: PageProps<"/admin/customers/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const db = await getDb();
  const customer = await getCustomer(db, id);
  if (!customer) notFound();
  const [enquiries, emails] = await Promise.all([
    customerEnquiries(db, id),
    emailsForCustomer(db, id),
  ]);
  const won = enquiries.filter((e) => e.stage === "won");
  const orderValue = won.reduce((n, e) => n + (e.role === "buyer" ? (e.orderValue ?? 0) : 0), 0);
  return (
    <>
      <PageHeader
        crumbs={[
          { href: "/admin/customers", label: "Customers" },
          { href: `/admin/customers/${id}`, label: customerDisplayName(customer) },
        ]}
        title={customerDisplayName(customer)}
        description={[
          customerTypeLabel(customer.type),
          customer.city,
          customer.email,
          customer.phone,
        ]
          .filter(Boolean)
          .join(" · ")}
      />
      {query.merged === "1" && (
        <p
          role="status"
          className="rounded-[10px] border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
        >
          Added to this customer. Blank details were filled in; nothing saved was changed.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Enquiries", String(enquiries.length)],
          ["Won", String(won.length)],
          [
            customer.type === "referral_partner" ? "Referred" : "Order value",
            customer.type === "referral_partner"
              ? String(enquiries.filter((e) => e.role === "referrer").length)
              : orderValue
                ? formatInr(orderValue)
                : "–",
          ],
        ].map(([label, value]) => (
          <Card key={label} className="p-4">
            <p className="text-xs font-bold tracking-[0.08em] text-crm-muted uppercase">{label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-crm-navy">{value}</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-5 crm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card aria-labelledby="enq-heading">
            <CardHeader id="enq-heading" title={`Enquiries · ${enquiries.length}`} />
            {enquiries.length === 0 ? (
              <EmptyState title="No enquiries yet" />
            ) : (
              <div className={table.wrap}>
                <table className={table.table}>
                  <thead>
                    <tr className={table.headRow}>
                      <th className={table.th}>Enquiry</th>
                      <th className={table.th}>From</th>
                      <th className={table.th}>Products</th>
                      <th className={table.th}>Stage</th>
                      <th className={table.th}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enquiries.map((e) => (
                      <tr key={e.reference} className={table.row}>
                        <td className={table.td}>
                          <Link href={`/admin/enquiries/${e.reference}`} className={mono}>
                            {e.reference}
                          </Link>
                          {e.role === "referrer" && (
                            <Chip tone="amber" className="ml-1.5">
                              Referred
                            </Chip>
                          )}
                        </td>
                        <td className={cn(table.td, "text-crm-body")}>
                          {e.role === "buyer" ? e.person || "–" : "–"}
                        </td>
                        <td className={cn(table.td, "text-crm-body")}>{e.products || "–"}</td>
                        <td className={table.td}>
                          {isStage(e.stage) ? <StageChip stage={e.stage} /> : e.stage}
                        </td>
                        <td className={cn(table.td, "text-crm-muted")}>{dateTime(e.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <Card aria-labelledby="mail-heading">
            <CardHeader id="mail-heading" title={`Emails · ${emails.length}`} />
            {emails.length === 0 ? (
              <EmptyState title="No emails yet" />
            ) : (
              <ul className="divide-y divide-crm-row border-t border-crm-row">
                {emails.map((m) => (
                  <li key={m.id}>
                    <Link
                      href={`/admin/email?id=${m.id}`}
                      className="block px-[18px] py-3 hover:bg-crm-hover hover:no-underline"
                    >
                      <span className="flex justify-between gap-2 text-[13px]">
                        <b className="truncate text-ink">{m.subject || "(no subject)"}</b>
                        <span className="shrink-0 text-xs text-crm-muted">
                          {dateTime(m.sentAt)}
                        </span>
                      </span>
                      <span className="line-clamp-1 text-xs text-crm-muted">
                        {m.direction === "out" ? "You: " : ""}
                        {m.body.slice(0, 160)}
                      </span>
                      <span className="mt-1 block">{categoryChip(m)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-5 self-start">
          <ContactsCard kind="customer" ownerId={customer.id} />
          <Card className="p-[18px]" aria-labelledby="details-heading">
            <h2
              id="details-heading"
              className="mb-3 font-display text-base font-bold text-crm-navy"
            >
              Details
            </h2>
            <CrmForm action={saveCustomerAction} submitLabel="Save customer">
              <input type="hidden" name="id" value={customer.id} />
              <CustomerFields customer={customer} />
            </CrmForm>
            {user.role === "owner" && (
              <div className="mt-4 border-t border-crm-row pt-3">
                <ActionButton
                  action={deleteCustomerAction}
                  fields={{ id: customer.id }}
                  className={cn(btn.base, btn.danger, btn.small)}
                >
                  Delete customer
                </ActionButton>
                <p className="mt-1 text-xs text-crm-muted">
                  Enquiries stay; they lose the link to this record.
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
