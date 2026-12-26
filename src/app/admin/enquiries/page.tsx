import {
  ChevronDown,
  Filter,
  Globe,
  Trash2,
  Upload,
  User,
  UserX,
  Users,
  CalendarDays,
  X,
} from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import {
  EnquiryCards,
  EnquiryTable,
  listColumns,
  type ListColumn,
} from "@/components/crm/enquiry-list";
import {
  AutoSubmitSelect,
  COLUMNS_COOKIE,
  ManageColumns,
  RefreshButton,
} from "@/components/crm/list-controls";
import { btn, Card, EmptyState, field, PageHeader } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { catalogLookup } from "@/lib/crm/catalog";
import { todayIso } from "@/lib/crm/dates";
import { emailCounts } from "@/lib/crm/emails";
import {
  ensureAllProducts,
  filterColumns,
  listCounts,
  listEnquiries,
  teamMembers,
  type EnquiryView,
  type FollowUpGroup,
} from "@/lib/crm/enquiries";
import { columnParam, enquiriesHref, enquiryListParams, ROW_CHOICES } from "@/lib/crm/query";
import { sources, stages } from "@/lib/crm/values";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Enquiries" };

const viewTabs: { id: EnquiryView; label: string; icon: typeof Globe }[] = [
  { id: "all", label: "All", icon: Globe },
  { id: "mine", label: "My enquiries", icon: User },
  { id: "team", label: "Team's", icon: Users },
  { id: "unassigned", label: "Unassigned", icon: UserX },
  { id: "deleted", label: "Deleted", icon: Trash2 },
];

const followUpChips: { id: FollowUpGroup; label: string; className: string }[] = [
  { id: "today", label: "Today's follow-ups", className: "bg-crm-teal-soft text-crm-teal" },
  { id: "pending", label: "Pending", className: "bg-crm-amber-soft text-crm-amber" },
  { id: "overdue", label: "Overdue", className: "bg-crm-red-soft text-crm-red" },
];

const sortOptions: [string, string][] = [
  ["created_desc", "Created · newest"],
  ["created_asc", "Created · oldest"],
  ["follow_up", "Follow-up date"],
  ["reference", "Enquiry no."],
];

const columnNames: Record<string, string> = {
  reference: "Enquiry no.",
  buyer: "Buyer",
  poc: "POC",
  product: "Product",
  source: "Source",
  created: "Created",
  stage: "Stage",
  followUp: "Follow-up",
  note: "Last conversation note",
};

/** A header-menu sort (buyer_asc) in words, for the sort dropdown. */
function columnSortLabel(sort: string | undefined) {
  const m = sort?.match(/^(\w+)_(asc|desc)$/);
  if (!m || !columnNames[m[1]!] || sortOptions.some(([v]) => v === sort)) return undefined;
  return `${columnNames[m[1]!]} · ${m[2] === "asc" ? "A to Z" : "Z to A"}`;
}

export default async function EnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  const user = await requireUser();
  const params = await searchParams;
  const { filter, page, pageSize, stageParam } = enquiryListParams(params, user.id);
  const db = await getDb();
  await ensureAllProducts(db, catalogLookup());
  const jar = await cookies();
  const hidden = (jar.get(COLUMNS_COOKIE)?.value ?? "")
    .split(".")
    .filter((c): c is ListColumn => listColumns.some((l) => l.id === c));
  const [counts, team, list, mail] = await Promise.all([
    listCounts(db, filter.view ?? "all", user.id),
    teamMembers(db),
    listEnquiries(db, { ...filter, limit: pageSize, offset: (page - 1) * pageSize }),
    emailCounts(db),
  ]);
  const today = todayIso();
  const pages = Math.max(1, Math.ceil(list.total / pageSize));
  const first = list.total ? (page - 1) * pageSize + 1 : 0;
  const last = Math.min(list.total, page * pageSize);
  const deletedView = filter.view === "deleted";
  const filtersOn =
    Boolean(filter.source || filter.owner || filter.waitingOnSuppliers) ||
    Boolean(filter.from || filter.to);
  const columnKeys = filterColumns.map(columnParam);
  const query = new URLSearchParams(
    Object.entries(params).flatMap(([k, v]) => {
      const value = Array.isArray(v) ? v[0] : v;
      return value ? [[k, value]] : [];
    }),
  ).toString();
  const columnSearches = filterColumns.flatMap((c) => {
    const value = filter.columns?.[c];
    return value ? [{ column: c, value }] : [];
  });
  const extraSort = columnSortLabel(filter.sort);
  const keep = (names: string[]) =>
    names.map((n) => {
      const v = params[n];
      const value = Array.isArray(v) ? v[0] : v;
      return value ? <input key={n} type="hidden" name={n} value={value} /> : null;
    });

  const stageTabs = [
    ...stages.map((s) => ({
      id: s.id as string,
      label: s.label,
      count: counts.byStage[s.id],
      href: enquiriesHref(params, { stage: s.id, fu: undefined }),
    })),
  ];
  const pageHref = (n: number) => enquiriesHref(params, { page: n === 1 ? undefined : String(n) });
  const pageNumbers = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pages || Math.abs(n - page) <= 1,
  );

  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Every enquiry from the website, email, phone and WhatsApp, fresh or referred by another business."
      />

      <Card className="flex flex-col gap-3 px-[14px] py-3">
        <nav
          aria-label="Whose enquiries"
          className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5"
        >
          {viewTabs.map((t) => {
            const on = (filter.view ?? "all") === t.id;
            const Icon = t.icon;
            return (
              <Link
                key={t.id}
                href={enquiriesHref(params, { who: t.id === "all" ? undefined : t.id })}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full py-1 pr-3.5 pl-1 text-[13px] font-semibold whitespace-nowrap hover:no-underline",
                  on ? "bg-crm-blue-soft text-crm-navy" : "text-crm-body hover:bg-crm-hover",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full",
                    on ? "bg-primary text-white" : "bg-crm-grey-soft text-crm-muted",
                  )}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                </span>
                {t.label}
                <span className="font-normal text-crm-muted">({counts.views[t.id]})</span>
              </Link>
            );
          })}
        </nav>

        <nav aria-label="Stages" className="-mx-1 overflow-x-auto px-1">
          <ul className="flex min-w-max items-end gap-1 border-b border-crm-row">
            <li>
              <details className="relative">
                <summary
                  className={cn(
                    "flex cursor-pointer list-none flex-col items-center border-b-[3px] px-3 pt-1 pb-2 text-[13px] font-semibold [&::-webkit-details-marker]:hidden",
                    stageParam === "active" || stageParam === "all"
                      ? "border-primary text-crm-navy"
                      : "border-transparent text-crm-body",
                  )}
                >
                  <span className="flex items-center gap-1">
                    {stageParam === "all" ? "All stages" : "Active enquiries"}
                    <ChevronDown aria-hidden="true" className="size-3.5" />
                  </span>
                  <span className="text-xs font-normal text-crm-muted">
                    ({stageParam === "all" ? counts.views[filter.view ?? "all"] : counts.active})
                  </span>
                </summary>
                <div className="absolute left-0 z-40 mt-1 w-52 rounded-[10px] border border-crm-line bg-canvas p-1 shadow-lg">
                  <Link
                    href={enquiriesHref(params, { stage: undefined })}
                    className="block rounded-[6px] px-3 py-2 text-[13px] font-semibold text-crm-body hover:bg-crm-hover hover:no-underline"
                  >
                    Active enquiries ({counts.active})
                  </Link>
                  <Link
                    href={enquiriesHref(params, { stage: "all" })}
                    className="block rounded-[6px] px-3 py-2 text-[13px] font-semibold text-crm-body hover:bg-crm-hover hover:no-underline"
                  >
                    All stages
                  </Link>
                </div>
              </details>
            </li>
            <li>
              <Link
                href="/admin/enquiries/potential"
                className="flex flex-col items-center border-b-[3px] border-transparent px-3 pt-1 pb-2 text-[13px] font-semibold text-crm-body hover:no-underline"
              >
                Potential New
                <span className="text-xs font-normal text-crm-muted">({mail.potential})</span>
              </Link>
            </li>
            {stageTabs.map((t) => {
              const on = stageParam === t.id;
              return (
                <li key={t.id}>
                  <Link
                    href={t.href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "flex flex-col items-center border-b-[3px] px-3 pt-1 pb-2 text-[13px] font-semibold whitespace-nowrap hover:no-underline",
                      on ? "border-primary text-crm-navy" : "border-transparent text-crm-body",
                    )}
                  >
                    {t.label}
                    <span className="text-xs font-normal text-crm-muted">({t.count})</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {!deletedView && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12.5px] text-crm-muted">Follow-ups</span>
            {followUpChips.map((c) => {
              const on = filter.followUp === c.id;
              return (
                <Link
                  key={c.id}
                  href={enquiriesHref(params, { fu: on ? undefined : c.id })}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "rounded-full px-3 py-1 text-[12.5px] font-bold hover:no-underline",
                    c.className,
                    on && "ring-2 ring-current",
                  )}
                >
                  {c.label} · {counts.followUps[c.id]}
                </Link>
              );
            })}
            <RefreshButton />
          </div>
        )}
      </Card>

      <form
        id="enquiry-export"
        method="get"
        action="/api/admin/enquiries/crm-export"
        className="hidden"
      >
        {keep([
          "stage",
          "who",
          "fu",
          "source",
          "owner",
          "q",
          "waiting",
          "date",
          "from",
          "to",
          "sort",
          ...columnKeys,
        ])}
      </form>

      <Card className="overflow-visible">
        <form
          action="/admin/enquiries"
          className="flex flex-wrap items-stretch divide-crm-line [&>*]:border-crm-line"
        >
          {keep(["stage", "who", "fu", ...columnKeys])}
          <div className="flex min-w-[240px] flex-[1_1_360px] items-center gap-2 px-3">
            <label htmlFor="enquiry-q" className="sr-only">
              Search enquiries
            </label>
            <input
              id="enquiry-q"
              name="q"
              type="search"
              defaultValue={filter.query}
              placeholder="Search by enquiry no., company, POC, product, CAS or email"
              className="h-[42px] min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-crm-muted/80 focus:outline-none"
            />
            <span className="hidden text-xs text-crm-muted md:inline">Press Enter to search</span>
          </div>
          <button
            type="submit"
            form="enquiry-export"
            className="flex h-[42px] items-center gap-2 bg-accent px-4 text-[13px] font-bold text-white hover:brightness-95 max-sm:flex-1 max-sm:justify-center"
          >
            <Upload aria-hidden="true" className="size-4" />
            Export
          </button>
          <details className="relative border-l">
            <summary className="flex h-[42px] cursor-pointer list-none items-center gap-2 px-3.5 text-[13px] text-crm-body hover:bg-crm-hover [&::-webkit-details-marker]:hidden">
              <CalendarDays aria-hidden="true" className="size-4" />
              Date:
              <b className="font-semibold">
                {filter.dateField === "created" ? "Created date" : "Follow-up date"}
              </b>
              <ChevronDown aria-hidden="true" className="size-3.5" />
            </summary>
            <div className="absolute right-0 z-40 mt-1 grid w-72 gap-2.5 rounded-[10px] border border-crm-line bg-canvas p-3 shadow-lg">
              <label>
                <span className={field.label}>Date to use</span>
                <select
                  name="date"
                  defaultValue={filter.dateField ?? "follow_up"}
                  className={field.input}
                >
                  <option value="follow_up">Follow-up date</option>
                  <option value="created">Created date</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className={field.label}>From</span>
                  <input
                    type="date"
                    name="from"
                    defaultValue={filter.from}
                    className={field.input}
                  />
                </label>
                <label>
                  <span className={field.label}>To</span>
                  <input type="date" name="to" defaultValue={filter.to} className={field.input} />
                </label>
              </div>
              <button className={cn(btn.base, btn.primary, btn.small)}>Apply</button>
            </div>
          </details>
          <div className="border-l max-crm:hidden">
            <ManageColumns columns={[...listColumns]} hidden={hidden} />
          </div>
          <details className="relative">
            <summary
              className={cn(
                "flex h-[42px] cursor-pointer list-none items-center gap-2 bg-crm-navy px-4 text-[13px] font-bold text-white [&::-webkit-details-marker]:hidden",
                filtersOn && "ring-2 ring-accent ring-inset",
              )}
            >
              <Filter aria-hidden="true" className="size-4" />
              Filter{filtersOn ? " · on" : ""}
            </summary>
            <div className="absolute right-0 z-40 mt-1 grid w-72 gap-2.5 rounded-[10px] border border-crm-line bg-canvas p-3 shadow-lg">
              <label>
                <span className={field.label}>Source</span>
                <select name="source" defaultValue={filter.source ?? ""} className={field.input}>
                  <option value="">All sources</option>
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={field.label}>Owner</span>
                <select name="owner" defaultValue={filter.owner ?? ""} className={field.input}>
                  <option value="">Anyone</option>
                  <option value="none">Unassigned</option>
                  {team.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>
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
              <div className="flex gap-2">
                <button className={cn(btn.base, btn.primary, btn.small)}>Apply</button>
                <Link
                  href={enquiriesHref(params, {
                    source: undefined,
                    owner: undefined,
                    waiting: undefined,
                    date: undefined,
                    from: undefined,
                    to: undefined,
                  })}
                  className={cn(btn.base, btn.outline, btn.small)}
                >
                  Clear
                </Link>
              </div>
            </div>
          </details>
          <div className="flex items-center border-l">
            <AutoSubmitSelect name="sort" value={filter.sort ?? "created_desc"} label="Sort by">
              {extraSort && <option value={filter.sort}>{extraSort}</option>}
              {sortOptions.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </AutoSubmitSelect>
            <AutoSubmitSelect name="rows" value={String(pageSize)} label="Rows per page">
              {ROW_CHOICES.map((n) => (
                <option key={n} value={n}>
                  {n} rows
                </option>
              ))}
            </AutoSubmitSelect>
          </div>
        </form>
      </Card>

      {columnSearches.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]" aria-label="Column searches">
          <span className="text-crm-muted">Searching columns:</span>
          {columnSearches.map((s) => (
            <Link
              key={s.column}
              href={enquiriesHref(params, { [columnParam(s.column)]: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full bg-crm-blue-soft px-3 py-1 font-semibold text-primary hover:no-underline"
            >
              {columnNames[s.column]} contains “{s.value}”
              <X aria-hidden="true" className="size-3.5" />
              <span className="sr-only">, remove</span>
            </Link>
          ))}
          {columnSearches.length > 1 && (
            <Link
              href={enquiriesHref(
                params,
                Object.fromEntries(columnKeys.map((k) => [k, undefined])),
              )}
              className="font-semibold"
            >
              Clear all
            </Link>
          )}
        </div>
      )}

      <Card className="overflow-hidden">
        {deletedView && (
          <p className="border-b border-crm-row bg-crm-amber-soft px-[18px] py-2.5 text-[13px] text-crm-amber">
            Deleted enquiries are hidden everywhere else. Use More → Restore to bring one back.
          </p>
        )}
        {list.rows.length === 0 ? (
          <EmptyState title={deletedView ? "Nothing deleted" : "No enquiries match"}>
            {deletedView ? (
              "Deleted enquiries appear here and can be restored."
            ) : (
              <>
                Change the filters, or <Link href="/admin/enquiries/new">add an enquiry</Link> taken
                by phone, email or WhatsApp.
              </>
            )}
          </EmptyState>
        ) : (
          <>
            <EnquiryTable
              rows={list.rows}
              today={today}
              hidden={hidden}
              selectable
              menus={{ query }}
              className="max-crm:hidden"
            />
            <p className="flex justify-between gap-3 border-t border-crm-row px-[18px] py-2 text-xs text-crm-muted max-crm:hidden">
              <span>
                Click a column heading to sort A to Z or Z to A, or search it · scroll sideways for
                more columns
              </span>
              <span>
                Columns · {listColumns.length - hidden.length + 2} of {listColumns.length + 2} shown
              </span>
            </p>
            <p className="px-4 pt-3 text-[13px] text-crm-muted crm:hidden">
              {list.total ? `${first}–${last}` : 0} of {list.total} · tap a card to open
            </p>
            <EnquiryCards rows={list.rows} today={today} className="crm:hidden" />
          </>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-crm-row px-[18px] py-3">
          <p className="text-[13px] text-crm-muted">
            Showing {first}–{last} of {list.total}
            {deletedView ? " deleted" : " registered"}
            {!deletedView && mail.potential > 0 && ` · plus ${mail.potential} potential new`}
          </p>
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center gap-1.5">
              <PageLink href={page > 1 ? pageHref(page - 1) : undefined} label="Previous page">
                ‹
              </PageLink>
              {pageNumbers.map((n, i) => (
                <span key={n} className="flex items-center gap-1.5">
                  {i > 0 && n - pageNumbers[i - 1]! > 1 && (
                    <span className="text-crm-muted">…</span>
                  )}
                  <PageLink href={pageHref(n)} current={n === page} label={`Page ${n}`}>
                    {n}
                  </PageLink>
                </span>
              ))}
              <PageLink href={page < pages ? pageHref(page + 1) : undefined} label="Next page">
                ›
              </PageLink>
            </nav>
          )}
        </div>
      </Card>
    </>
  );
}

function PageLink({
  href,
  current,
  label,
  children,
}: {
  href?: string;
  current?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  const cls = cn(
    "flex size-9 items-center justify-center rounded-[8px] border text-[13px] font-semibold hover:no-underline",
    current
      ? "border-crm-navy bg-crm-navy text-white"
      : "border-crm-line bg-canvas text-crm-body hover:bg-crm-hover",
  );
  if (!href)
    return (
      <span className={cn(cls, "opacity-40")} aria-hidden="true">
        {children}
      </span>
    );
  return (
    <Link
      href={href}
      className={cls}
      aria-label={label}
      aria-current={current ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
