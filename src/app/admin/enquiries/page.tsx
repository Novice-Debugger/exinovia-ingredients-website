import type { Metadata } from "next";
import Link from "next/link";
import {
  btn,
  ButtonLink,
  Card,
  Chip,
  EmptyState,
  field,
  FollowUpText,
  mono,
  PageHeader,
  StageChip,
  stageTone,
  table,
  toneClass,
} from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { catalogLookup } from "@/lib/crm/catalog";
import { emailCounts } from "@/lib/crm/emails";
import { dateTime, todayIso } from "@/lib/crm/dates";
import {
  ensureAllProducts,
  listEnquiries,
  stageCounts,
  teamMembers,
  type EnquirySummary,
} from "@/lib/crm/enquiries";
import { enquiriesHref, enquiryListParams, PAGE_SIZE } from "@/lib/crm/query";
import { quantityText } from "@/lib/crm/rfq-email";
import { sourceLabel, sources, stages } from "@/lib/crm/values";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Enquiries" };

const productLine = (p: EnquirySummary["products"][number]) =>
  [p.name, quantityText(p.quantity, p.unit)].filter(Boolean).join(" · ");

function FollowUpCell({ e }: { e: EnquirySummary }) {
  const supplier =
    e.supplierFollowUpOn && (!e.buyerFollowUpOn || e.supplierFollowUpOn <= e.buyerFollowUpOn);
  if (supplier)
    return (
      <FollowUpText
        on={e.supplierFollowUpOn!}
        prefix={e.supplierFollowUpCount > 1 ? "Suppliers" : (e.supplierFollowUpName ?? "Supplier")}
      />
    );
  if (e.buyerFollowUpOn) return <FollowUpText on={e.buyerFollowUpOn} prefix="Buyer" />;
  return <span className="text-crm-muted">–</span>;
}

export default async function EnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  await requireUser();
  const params = await searchParams;
  const { filter, page, view } = enquiryListParams(params);
  const db = await getDb();
  await ensureAllProducts(db, catalogLookup());
  const [counts, team, list, mail] = await Promise.all([
    stageCounts(db),
    teamMembers(db),
    view === "list"
      ? listEnquiries(db, { ...filter, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE })
      : Promise.resolve(undefined),
    emailCounts(db),
  ]);
  const today = todayIso();
  const open = counts.byStage.registered + counts.byStage.sourcing + counts.byStage.quoted;
  const exportHref = `/api/admin/enquiries/export${filter.stage ? `?stage=${filter.stage}` : ""}`;

  const chips = [
    {
      label: `All · ${counts.total}`,
      active: !filter.stage && !filter.followUpsDue,
      href: enquiriesHref(params, { stage: undefined, due: undefined }),
    },
    ...stages.map((s) => ({
      label: `${s.label} · ${counts.byStage[s.id]}`,
      active: filter.stage === s.id,
      href: enquiriesHref(params, { stage: s.id, due: undefined }),
      tone: stageTone[s.id],
    })),
    {
      label: `Follow-ups due · ${counts.followUpsDue}`,
      active: !!filter.followUpsDue,
      href: enquiriesHref(params, { due: "1", stage: undefined }),
      danger: counts.followUpsDue > 0,
    },
  ];

  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Every enquiry from the website, email, phone and WhatsApp, fresh or referred by another business."
        actions={
          <>
            <ButtonLink href="/admin/enquiries/potential" tone="outline">
              Potential · {mail.potential}
            </ButtonLink>
            <nav
              aria-label="View"
              className="flex rounded-[10px] bg-[#e9eef5] p-1 text-[13px] font-semibold"
            >
              {(["list", "board"] as const).map((v) => (
                <Link
                  key={v}
                  href={enquiriesHref(params, { view: v === "list" ? undefined : "board" })}
                  aria-current={view === v ? "page" : undefined}
                  className={cn(
                    "rounded-[8px] px-3.5 py-1.5 capitalize hover:no-underline",
                    view === v ? "bg-canvas text-crm-navy shadow-sm" : "text-crm-body",
                  )}
                >
                  {v}
                </Link>
              ))}
            </nav>
            <ButtonLink href="/admin/enquiries/new" tone="primary">
              + New enquiry
            </ButtonLink>
          </>
        }
      />

      {view === "list" && (
        <>
          <nav aria-label="Stages" className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <Link
                key={c.label}
                href={c.href}
                aria-current={c.active ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-[13px] font-semibold hover:no-underline",
                  c.active
                    ? "border-crm-navy bg-crm-navy text-white"
                    : "danger" in c && c.danger
                      ? "border-crm-red/25 bg-crm-red-soft text-crm-red"
                      : "border-crm-line bg-canvas text-crm-body hover:bg-crm-hover",
                )}
              >
                {c.label}
              </Link>
            ))}
          </nav>

          <form className="flex flex-wrap items-center gap-2.5" action="/admin/enquiries">
            {filter.stage && <input type="hidden" name="stage" value={filter.stage} />}
            {filter.followUpsDue && <input type="hidden" name="due" value="1" />}
            <label className="sr-only" htmlFor="enquiry-q">
              Search enquiries
            </label>
            <input
              id="enquiry-q"
              name="q"
              type="search"
              defaultValue={filter.query}
              placeholder="Reference, customer, product, CAS or email"
              className={cn(field.input, "min-w-[220px] flex-[1_1_320px]")}
            />
            <label className="sr-only" htmlFor="enquiry-source">
              Source
            </label>
            <select
              id="enquiry-source"
              name="source"
              defaultValue={filter.source ?? ""}
              className={cn(field.input, "w-auto")}
            >
              <option value="">Source: all</option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="enquiry-owner">
              Owner
            </label>
            <select
              id="enquiry-owner"
              name="owner"
              defaultValue={filter.owner ?? ""}
              className={cn(field.input, "w-auto")}
            >
              <option value="">Owner: anyone</option>
              <option value="none">Unassigned</option>
              {team.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-[13px] text-crm-body">
              <input
                type="checkbox"
                name="waiting"
                value="1"
                defaultChecked={filter.waitingOnSuppliers}
                className="size-4 accent-primary"
              />
              Waiting on suppliers only
            </label>
            <button className={cn(btn.base, btn.outline)}>Apply</button>
          </form>

          <Card className="overflow-hidden">
            {list!.rows.length === 0 ? (
              <EmptyState title="No enquiries match">
                Change the filters, or <Link href="/admin/enquiries/new">add an enquiry</Link> taken
                by phone, email or WhatsApp.
              </EmptyState>
            ) : (
              <>
                <div className={table.wrap}>
                  <table className={cn(table.table, "min-w-[980px]")}>
                    <thead>
                      <tr className={table.headRow}>
                        <th className={table.th}>Reference</th>
                        <th className={table.th}>Received</th>
                        <th className={table.th}>Customer</th>
                        <th className={table.th}>Products</th>
                        <th className={table.th}>Source / type</th>
                        <th className={table.th}>Stage</th>
                        <th className={table.th}>Follow-up</th>
                        <th className={table.th}>Suppliers</th>
                        <th className={table.th}>Owner</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list!.rows.map((e) => {
                        const due =
                          (e.buyerFollowUpOn && e.buyerFollowUpOn <= today) ||
                          (e.supplierFollowUpOn && e.supplierFollowUpOn <= today);
                        return (
                          <tr key={e.id} className={table.row}>
                            <td className={cn(table.td, "whitespace-nowrap")}>
                              <Link href={`/admin/enquiries/${e.reference}`} className={mono}>
                                {e.reference}
                              </Link>
                            </td>
                            <td className={cn(table.td, "text-crm-body")}>
                              {dateTime(e.createdAt)}
                            </td>
                            <td className={table.td}>
                              <b className="font-semibold">
                                {e.customer.name || e.customer.organisation || "Unnamed"}
                              </b>
                              {e.customer.name && e.customer.organisation && (
                                <span className="block text-[12.5px] text-crm-muted">
                                  {e.customer.organisation}
                                </span>
                              )}
                            </td>
                            <td className={table.td}>
                              {e.products.length === 0 ? (
                                <span className="text-crm-muted">Not added yet</span>
                              ) : (
                                <>
                                  {e.products.length > 1 && (
                                    <span className="block text-[12.5px] text-crm-muted">
                                      {e.products.length} products
                                    </span>
                                  )}
                                  {e.products.slice(0, 2).map((p, i) => (
                                    <span key={i} className="block">
                                      {productLine(p)}
                                    </span>
                                  ))}
                                  {e.products.length > 2 && (
                                    <span className="block text-[12.5px] text-crm-muted">
                                      + {e.products.length - 2} more
                                    </span>
                                  )}
                                </>
                              )}
                            </td>
                            <td className={table.td}>
                              <Chip tone={e.type === "reference" ? "amber" : "blue"}>
                                {e.type === "reference" ? "Reference" : sourceLabel(e.source)}
                              </Chip>
                              {e.type === "reference" && (
                                <span className="mt-1 block text-[12.5px] text-crm-muted">
                                  {sourceLabel(e.source)}
                                  {e.referrer?.business ? ` · via ${e.referrer.business}` : ""}
                                </span>
                              )}
                            </td>
                            <td className={table.td}>
                              <StageChip stage={e.stage} />
                              {e.stage === "quoted" && e.buyerSteps.includes("po_received") && (
                                <span className="mt-1 block text-[12.5px] font-semibold text-crm-green">
                                  PO received · confirm
                                </span>
                              )}
                              {due && (
                                <span className="mt-1 block text-[12.5px] font-semibold text-crm-red">
                                  Follow-up due
                                </span>
                              )}
                            </td>
                            <td className={cn(table.td, "text-crm-body")}>
                              <FollowUpCell e={e} />
                            </td>
                            <td className={cn(table.td, "text-crm-body")}>
                              {e.suppliersAsked
                                ? `${e.suppliersReplied} / ${e.suppliersAsked} replied`
                                : "–"}
                            </td>
                            <td className={cn(table.td, "text-crm-body")}>
                              {e.ownerName ?? "Unassigned"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-crm-row px-[18px] py-3 text-[13px] text-crm-muted">
                  <span>
                    Showing {(page - 1) * PAGE_SIZE + 1}–
                    {(page - 1) * PAGE_SIZE + list!.rows.length} of {list!.total} · newest first
                  </span>
                  <div className="flex gap-2">
                    <a href={exportHref} className={cn(btn.base, btn.outline, btn.small)}>
                      Export CSV
                    </a>
                    {page > 1 && (
                      <ButtonLink small href={enquiriesHref(params, { page: String(page - 1) })}>
                        Previous page
                      </ButtonLink>
                    )}
                    {page * PAGE_SIZE < list!.total && (
                      <ButtonLink small href={enquiriesHref(params, { page: String(page + 1) })}>
                        Next page
                      </ButtonLink>
                    )}
                  </div>
                </div>
              </>
            )}
          </Card>
          <p className="text-xs text-crm-muted">{open} open enquiries.</p>
        </>
      )}

      {view === "board" && <Board />}
    </>
  );
}

const boardLimit = 40;

async function Board() {
  const db = await getDb();
  const columns = await Promise.all(
    stages.map(async (s) => ({
      stage: s,
      ...(await listEnquiries(db, { stage: s.id, limit: boardLimit })),
    })),
  );
  const today = todayIso();
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <div className="grid min-w-[1100px] grid-cols-5 gap-3">
        {columns.map(({ stage, rows, total }) => (
          <section
            key={stage.id}
            aria-labelledby={`col-${stage.id}`}
            className="flex min-w-0 flex-col gap-2 rounded-[14px] bg-[#e9eef5] p-2.5"
          >
            <h2
              id={`col-${stage.id}`}
              className="flex items-center justify-between px-1 pt-1 text-[13px] font-bold text-crm-navy"
            >
              {stage.label}
              <span
                className={cn("rounded-full px-2 py-0.5 text-xs", toneClass[stageTone[stage.id]])}
              >
                {total}
              </span>
            </h2>
            {rows.length === 0 && <p className="px-1 py-3 text-xs text-crm-muted">None</p>}
            {rows.map((e) => {
              const due =
                (e.buyerFollowUpOn && e.buyerFollowUpOn <= today) ||
                (e.supplierFollowUpOn && e.supplierFollowUpOn <= today);
              return (
                <Link
                  key={e.id}
                  href={`/admin/enquiries/${e.reference}`}
                  className="flex flex-col gap-1 rounded-[12px] border border-crm-line bg-canvas p-3 text-inherit hover:border-crm-outline hover:no-underline"
                >
                  <span className={cn(mono, "text-xs")}>{e.reference}</span>
                  <b className="text-[13.5px] font-semibold">
                    {e.customer.name || e.customer.organisation || "Unnamed"}
                  </b>
                  <span className="text-[12.5px] text-crm-body">
                    {e.products[0] ? productLine(e.products[0]) : "No products yet"}
                    {e.products.length > 1 ? ` + ${e.products.length - 1} more` : ""}
                  </span>
                  <span className="flex flex-wrap gap-1 pt-1">
                    {e.type === "reference" && <Chip tone="amber">Reference</Chip>}
                    {e.suppliersAsked > 0 && (
                      <Chip tone="grey">
                        {e.suppliersReplied}/{e.suppliersAsked} replied
                      </Chip>
                    )}
                    {due && <Chip tone="red">Follow-up due</Chip>}
                  </span>
                </Link>
              );
            })}
            {total > rows.length && (
              <Link
                href={`/admin/enquiries?stage=${stage.id}`}
                className="px-1 py-1 text-xs font-semibold"
              >
                All {total} →
              </Link>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
