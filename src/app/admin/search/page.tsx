import type { Metadata } from "next";
import Link from "next/link";
import {
  btn,
  Card,
  CardHeader,
  EmptyState,
  field,
  mono,
  PageHeader,
  StageChip,
} from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { listSuppliers } from "@/lib/admin/suppliers";
import { catalogueIngredients } from "@/lib/crm/catalog";
import { listEnquiries } from "@/lib/crm/enquiries";
import { listIngredients } from "@/lib/crm/ingredients";
import { quantityText } from "@/lib/crm/rfq-email";
import { cn } from "@/lib/utils";
import { customerDisplayName, customerTypeLabel, listCustomers } from "@/lib/crm/customers";
import { dateTime } from "@/lib/crm/dates";
import { listEmails } from "@/lib/crm/emails";

export const metadata: Metadata = { title: "Search" };

const LIMIT = 10;

export default async function SearchPage({ searchParams }: PageProps<"/admin/search">) {
  await requireUser();
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 120) ?? "";
  const db = await getDb();
  const [enquiries, suppliers, ingredients, customers, emails] = q
    ? await Promise.all([
        listEnquiries(db, { query: q, limit: LIMIT }).then((r) => r.rows),
        listSuppliers(db, { query: q, limit: LIMIT }),
        listIngredients(db, catalogueIngredients(), { query: q }).then((rows) =>
          rows.slice(0, LIMIT),
        ),
        listCustomers(db, { query: q, limit: LIMIT }).then((r) => r.rows),
        listEmails(db, { query: q, limit: LIMIT }).then((r) => r.rows),
      ])
    : [[], [], [], [], []];
  const total =
    enquiries.length + suppliers.length + ingredients.length + customers.length + emails.length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Search"
        description="Enquiries, customers, suppliers, ingredients and emails."
      />
      <form method="get" action="/admin/search" role="search" className="flex max-w-2xl gap-2">
        <label className="flex-1">
          <span className="sr-only">Search</span>
          <input
            name="q"
            type="search"
            defaultValue={q}
            className={field.input}
            placeholder="Code, customer, supplier, ingredient or CAS"
          />
        </label>
        <button type="submit" className={cn(btn.base, btn.primary)}>
          Search
        </button>
      </form>

      {!q ? null : total === 0 ? (
        <Card>
          <EmptyState title={`Nothing found for “${q}”`}>
            Check the spelling, or try part of a name or code.
          </EmptyState>
        </Card>
      ) : (
        <div className="grid items-start gap-5 crm:grid-cols-3">
          <Card aria-labelledby="search-enquiries">
            <CardHeader id="search-enquiries" title={`Enquiries (${enquiries.length})`} />
            <ul>
              {enquiries.map((e) => (
                <li key={e.id} className="border-t border-crm-row px-[18px] py-3">
                  <Link href={`/admin/enquiries/${e.reference}`} className="group block">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className={mono}>{e.reference}</span>
                      <StageChip stage={e.stage} />
                    </span>
                    <span className="mt-0.5 block text-[13.5px] font-semibold text-ink group-hover:underline">
                      {e.customer.organisation || e.customer.name || "No name"}
                    </span>
                    <span className="block text-xs text-crm-muted">
                      {e.products
                        .map((p) =>
                          [p.name, quantityText(p.quantity, p.unit)].filter(Boolean).join(" "),
                        )
                        .join(", ")}
                    </span>
                  </Link>
                </li>
              ))}
              {enquiries.length === 0 && (
                <li className="border-t border-crm-row px-[18px] py-3 text-sm text-crm-muted">
                  None.
                </li>
              )}
            </ul>
          </Card>
          <Card aria-labelledby="search-suppliers">
            <CardHeader id="search-suppliers" title={`Suppliers (${suppliers.length})`} />
            <ul>
              {suppliers.map((s) => (
                <li key={s.id} className="border-t border-crm-row px-[18px] py-3">
                  <Link
                    href={`/admin/suppliers/${s.id}`}
                    className="text-[13.5px] font-semibold text-primary hover:underline"
                  >
                    {s.name}
                  </Link>
                  <span className="block text-xs text-crm-muted">
                    {[s.city, s.state].filter(Boolean).join(", ")}
                    {s.ingredientCount ? ` · ${s.ingredientCount} ingredients` : ""}
                  </span>
                </li>
              ))}
              {suppliers.length === 0 && (
                <li className="border-t border-crm-row px-[18px] py-3 text-sm text-crm-muted">
                  None.
                </li>
              )}
            </ul>
          </Card>
          <Card aria-labelledby="search-ingredients">
            <CardHeader id="search-ingredients" title={`Ingredients (${ingredients.length})`} />
            <ul>
              {ingredients.map((r) => (
                <li key={r.key} className="border-t border-crm-row px-[18px] py-3">
                  <Link
                    href={`/admin/ingredients?key=${encodeURIComponent(r.key)}&q=${encodeURIComponent(q)}`}
                    className="text-[13.5px] font-semibold text-primary hover:underline"
                  >
                    {r.name}
                  </Link>
                  <span className="block text-xs text-crm-muted">
                    {r.cas ? `CAS ${r.cas} · ` : ""}
                    {r.suppliers} supplier{r.suppliers === 1 ? "" : "s"}
                  </span>
                </li>
              ))}
              {ingredients.length === 0 && (
                <li className="border-t border-crm-row px-[18px] py-3 text-sm text-crm-muted">
                  None.
                </li>
              )}
            </ul>
          </Card>
          <Card aria-labelledby="search-customers">
            <CardHeader id="search-customers" title={`Customers (${customers.length})`} />
            <ul>
              {customers.map((c) => (
                <li key={c.id} className="border-t border-crm-row px-[18px] py-3">
                  <Link
                    href={`/admin/customers/${c.id}`}
                    className="text-[13.5px] font-semibold text-primary hover:underline"
                  >
                    {customerDisplayName(c)}
                  </Link>
                  <span className="block text-xs break-all text-crm-muted">
                    {customerTypeLabel(c.type)}
                    {c.email ? ` · ${c.email}` : ""}
                  </span>
                </li>
              ))}
              {customers.length === 0 && (
                <li className="border-t border-crm-row px-[18px] py-3 text-sm text-crm-muted">
                  None.
                </li>
              )}
            </ul>
          </Card>
          <Card aria-labelledby="search-emails" className="crm:col-span-2">
            <CardHeader id="search-emails" title={`Emails (${emails.length})`} />
            <ul>
              {emails.map((m) => (
                <li key={m.id} className="border-t border-crm-row px-[18px] py-3">
                  <Link
                    href={`/admin/email?id=${m.id}`}
                    className="text-[13.5px] font-semibold text-primary hover:underline"
                  >
                    {m.subject || "(no subject)"}
                  </Link>
                  <span className="block text-xs text-crm-muted">
                    {m.fromName || m.fromEmail} · {dateTime(m.sentAt)}
                    {m.enquiryReference ? ` · ${m.enquiryReference}` : ""}
                  </span>
                </li>
              ))}
              {emails.length === 0 && (
                <li className="border-t border-crm-row px-[18px] py-3 text-sm text-crm-muted">
                  None.
                </li>
              )}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
