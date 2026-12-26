import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Timeline } from "@/components/crm/timeline";
import { ActionButton } from "@/components/crm/crm-form";
import { btn, Card, CardHeader, Chip } from "@/components/crm/ui";
import { restoreEnquiryAction } from "@/app/admin/enquiries/actions";
import { getDb, sql } from "@/lib/admin/db";
import { formatMoney } from "@/lib/admin/supplier-values";
import { rfqCompany } from "@/lib/admin/rfq-mail";
import { requireUser } from "@/lib/admin/session";
import { catalogLookup } from "@/lib/crm/catalog";
import {
  enquiryIdOf,
  ensureProducts,
  getEnquiry,
  listEvents,
  teamMembers,
} from "@/lib/crm/enquiries";
import { quantityText, renderEnquiryRfq } from "@/lib/crm/rfq-email";
import { getSettings } from "@/lib/crm/settings";
import {
  bestQuotes,
  getSourcing,
  recentPrices,
  refreshMatches,
  rfqContent,
} from "@/lib/crm/sourcing";
import { openStages } from "@/lib/crm/values";
import { cn } from "@/lib/utils";
import { BuyerPanel, customerName, initialMessage } from "./_parts/buyer";
import { EnquiryHeader } from "./_parts/header";
import { OutcomeBanner } from "./_parts/outcome";
import { SupplierDetail } from "./_parts/supplier-detail";
import { SuppliersPanel } from "./_parts/suppliers";
import {
  EmailComposer,
  EmailList,
  QuotationSection,
  ReadPrices,
  ThankYouCard,
} from "./_parts/mail";
import { linkEnquiryCustomers } from "@/lib/crm/customers";
import { emailsForEnquiry } from "@/lib/crm/emails";
import { listQuotations } from "@/lib/crm/quotations";
import { thankYouDraft } from "@/lib/crm/register";

export async function generateMetadata({
  params,
}: PageProps<"/admin/enquiries/[reference]">): Promise<Metadata> {
  const { reference } = await params;
  return { title: reference.slice(0, 40) };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function EnquiryPage({
  params,
  searchParams,
}: PageProps<"/admin/enquiries/[reference]">) {
  const user = await requireUser();
  const { reference } = await params;
  const query = await searchParams;
  const db = await getDb();
  const catalog = catalogLookup();

  const enquiryId = await enquiryIdOf(db, reference);
  if (!enquiryId) notFound();
  await ensureProducts(db, [enquiryId], catalog);
  let enquiry = await getEnquiry(db, reference);
  if (!enquiry) notFound();
  const open = openStages.includes(enquiry.stage);

  let sourcing = await getSourcing(db, enquiryId);
  if (open && enquiry.productRows.length > 0 && sourcing.suppliers.length === 0) {
    await refreshMatches(db, enquiryId, catalog);
    sourcing = await getSourcing(db, enquiryId);
    enquiry = (await getEnquiry(db, reference)) ?? enquiry;
  }

  if (!enquiry.customerId && (enquiry.customer.email || enquiry.customer.phone))
    await linkEnquiryCustomers(
      db,
      enquiryId,
      { ...enquiry.customer, city: enquiry.deliverTo },
      enquiry.referrer,
      "system",
    );
  const [events, team, settings, active, emails, quotations, thankYou] = await Promise.all([
    listEvents(db, enquiryId),
    teamMembers(db),
    getSettings(db),
    db.query(sql`SELECT id, name FROM suppliers WHERE status = 'active' ORDER BY name LIMIT 2000`),
    emailsForEnquiry(db, enquiryId),
    listQuotations(db, { enquiryId }).then((r) => r.rows),
    thankYouDraft(db, enquiryId),
  ]);
  const buyerEmails = emails.filter((m) => !m.supplierId && m.status !== "draft");
  const supplierEmails = (id: string) =>
    emails.filter((m) => m.supplierId === id && m.status !== "draft");
  const anyAsked = sourcing.suppliers.some((s) => s.rfqSentAt);
  const recent =
    open && !anyAsked ? await recentPrices(db, enquiryId, settings.recentPriceDays) : [];

  const onEnquiry = new Set(
    sourcing.suppliers.filter((s) => s.status !== "removed").map((s) => s.supplierId),
  );
  const others = active
    .map((r) => ({ id: String(r.id), name: String(r.name) }))
    .filter((s) => !onEnquiry.has(s.id));
  const supplierName = (id?: string) =>
    sourcing.suppliers.find((s) => s.supplierId === id)?.name ?? "Supplier";

  const view = one(query.view) === "all" ? "all" : "split";
  const supplierId = one(query.supplier);
  const selected = sourcing.suppliers.find(
    (s) => s.supplierId === supplierId && s.status !== "removed",
  );
  const side =
    one(query.side) === "suppliers" || (selected && one(query.side) !== "buyer")
      ? "suppliers"
      : "buyer";
  const showOutcome =
    enquiry.productRows.some((p) => p.outcome === "open") &&
    ((open && enquiry.buyerSteps.includes("po_received")) || (open && one(query.po) === "1"));

  let preview: { subject: string; text: string } | undefined;
  if (selected && one(query.preview) === "1") {
    const content = await rfqContent(db, enquiryId, selected.supplierId);
    if (content && content.products.length > 0) {
      const email = renderEnquiryRfq(content, { name: user.name, email: user.email }, rfqCompany);
      preview = { subject: email.subject, text: email.text };
    } else
      preview = {
        subject: "Nothing to ask",
        text: "This supplier lists none of the open products.",
      };
  }

  const earliestFollowUp = [enquiry.buyerFollowUpOn, enquiry.supplierFollowUpOn]
    .filter(Boolean)
    .sort()[0];
  const best = bestQuotes(sourcing.quotes);
  const base = `/admin/enquiries/${enquiry.reference}`;
  const tab = (active: boolean) =>
    cn(
      "inline-flex h-9 items-center rounded-[9px] px-3 text-[13px] font-semibold",
      active ? "bg-crm-navy text-white" : "text-crm-body hover:bg-crm-blue-soft",
    );

  return (
    <div className="flex flex-col gap-5">
      {one(query.created) === "1" && (
        <p
          role="status"
          className="rounded-[10px] bg-crm-green-soft px-3 py-2 text-[13px] text-crm-green"
        >
          Enquiry {enquiry.reference} registered. Suppliers that list these products are matched
          below.
        </p>
      )}
      {enquiry.deletedAt && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] bg-crm-amber-soft px-3 py-2 text-[13px] text-crm-amber"
        >
          <span>
            This enquiry was deleted{enquiry.deletedBy ? ` by ${enquiry.deletedBy}` : ""}. It is
            hidden from lists, the dashboard and reports until it is restored.
          </span>
          <ActionButton
            action={restoreEnquiryAction}
            fields={{ reference: enquiry.reference }}
            className={cn(btn.base, btn.outline, btn.small)}
            pendingLabel="Restoring…"
          >
            Restore
          </ActionButton>
        </div>
      )}
      <EnquiryHeader enquiry={enquiry} team={team} earliestFollowUp={earliestFollowUp} />

      {enquiry.productRows.length > 0 && (
        <ul
          aria-label="Products at a glance"
          className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4"
        >
          {enquiry.productRows.map((p) => {
            const quotes = sourcing.quotes.filter((q) => q.productId === p.id);
            const priced = quotes.filter((q) => q.status === "quoted");
            const bestQuote = quotes.find((q) => q.id === best.get(p.id));
            const chosen = quotes.find((q) => q.selected);
            const shown = chosen ?? bestQuote;
            return (
              <li
                key={p.id}
                className="rounded-[12px] border border-crm-line bg-canvas px-3.5 py-3"
              >
                <p className="truncate text-[13.5px] font-semibold text-ink" title={p.name}>
                  {p.name}
                </p>
                <p className="text-xs text-crm-muted">
                  {quantityText(p.quantity, p.unit) || "Quantity to be confirmed"} ·{" "}
                  {quotes.filter((q) => q.match !== "category").length} supplier(s) ·{" "}
                  {priced.length} priced
                </p>
                <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[13px]">
                  {p.outcome !== "open" ? (
                    <Chip tone={p.outcome === "won" ? "green" : "grey"}>
                      {p.outcome === "won" ? "Ordered" : "Not ordered"}
                    </Chip>
                  ) : shown?.price !== undefined ? (
                    <>
                      <b className="font-semibold text-ink">
                        {formatMoney(shown.price, shown.currency, shown.priceUnit)}
                      </b>
                      <Chip tone={chosen ? "teal" : "green"} className="text-[11px]">
                        {chosen ? "Chosen" : "Best"}
                      </Chip>
                    </>
                  ) : (
                    <span className="text-crm-muted">No price yet</span>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {showOutcome && (
        <OutcomeBanner enquiry={enquiry} fromPo={enquiry.buyerSteps.includes("po_received")} />
      )}
      {open && !showOutcome && enquiry.stage === "quoted" && enquiry.productRows.length > 0 && (
        <p className="text-[13px] text-crm-body">
          Order confirmed by phone or email?{" "}
          <Link href={`${base}?po=1`} className="font-semibold text-primary hover:underline">
            Record the buyer&apos;s order
          </Link>
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="Enquiry views"
          className="flex gap-1 rounded-[11px] border border-crm-line bg-canvas p-1"
        >
          <Link
            href={base}
            aria-current={view === "split" ? "page" : undefined}
            className={tab(view === "split")}
          >
            Buyer and suppliers
          </Link>
          <Link
            href={`${base}?view=all`}
            aria-current={view === "all" ? "page" : undefined}
            className={tab(view === "all")}
          >
            All activity
          </Link>
        </nav>
        {view === "split" && (
          <nav
            aria-label="Side"
            className="flex gap-1 rounded-[11px] border border-crm-line bg-canvas p-1 crm:hidden"
          >
            <Link
              href={`${base}?side=buyer`}
              aria-current={side === "buyer" ? "page" : undefined}
              className={tab(side === "buyer")}
            >
              Buyer
            </Link>
            <Link
              href={`${base}?side=suppliers${selected ? `&supplier=${selected.supplierId}` : ""}`}
              aria-current={side === "suppliers" ? "page" : undefined}
              className={tab(side === "suppliers")}
            >
              Suppliers
            </Link>
          </nav>
        )}
      </div>

      {view === "all" ? (
        <Card aria-labelledby="all-activity">
          <CardHeader id="all-activity" title="All activity" className="pb-2" />
          <div className="px-[18px] pb-[18px]">
            <Timeline
              events={events}
              names={{ customer: customerName(enquiry), supplier: supplierName }}
              initial={initialMessage(enquiry)}
            />
          </div>
        </Card>
      ) : (
        <div className="grid items-start gap-5 crm:grid-cols-2">
          <div className={cn("min-w-0", side !== "buyer" && "hidden crm:block")}>
            <BuyerPanel
              enquiry={enquiry}
              events={events}
              supplierName={supplierName}
              buyerFollowUpDays={settings.buyerFollowUpDays}
              banner={
                thankYou?.status === "draft" ? (
                  <ThankYouCard reference={enquiry.reference} draft={thankYou} />
                ) : undefined
              }
              quotation={<QuotationSection enquiry={enquiry} quotations={quotations} />}
              mail={
                <>
                  {enquiry.customer.email && (
                    <EmailComposer
                      id="compose"
                      open={query.compose === "1"}
                      reference={enquiry.reference}
                      to={enquiry.customer.email}
                      latest={buyerEmails.find((m) => m.direction === "in") ?? buyerEmails[0]}
                      defaultSubject={`Your enquiry ${enquiry.reference}`}
                    />
                  )}
                  <EmailList emails={buyerEmails} />
                </>
              }
            />
          </div>
          <div className={cn("min-w-0", side !== "suppliers" && "hidden crm:block")}>
            <SuppliersPanel
              enquiry={enquiry}
              sourcing={sourcing}
              others={others}
              recent={recent}
              activeSupplier={selected?.supplierId}
              detail={
                selected && (
                  <SupplierDetail
                    enquiry={enquiry}
                    supplier={selected}
                    quotes={sourcing.quotes.filter((q) => q.supplierId === selected.supplierId)}
                    events={events}
                    preview={preview}
                    readPrices={(() => {
                      const reply = supplierEmails(selected.supplierId).find(
                        (m) => m.direction === "in" && m.reading.prices,
                      );
                      return reply && open ? (
                        <ReadPrices
                          reference={enquiry.reference}
                          email={reply}
                          quotes={sourcing.quotes.filter(
                            (q) => q.supplierId === selected.supplierId,
                          )}
                          productName={(id) =>
                            enquiry.productRows.find((p) => p.id === id)?.name ?? "Product"
                          }
                        />
                      ) : undefined;
                    })()}
                    mail={
                      <>
                        {selected.emails.length > 0 && (
                          <EmailComposer
                            reference={enquiry.reference}
                            to={selected.emails.join(", ")}
                            supplierId={selected.supplierId}
                            latest={supplierEmails(selected.supplierId)[0]}
                            defaultSubject={`RFQ ${enquiry.reference}`}
                          />
                        )}
                        <EmailList emails={supplierEmails(selected.supplierId)} />
                      </>
                    }
                  />
                )
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
