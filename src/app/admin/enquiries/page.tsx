import {
  ChevronDown,
  Globe,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  User,
  UserX,
  Users,
  X,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  EnquiryCards,
  PREVIEW_COLUMN_COUNT,
  PreviewHead,
  PreviewPanel,
  previewCells,
  previewLabel,
} from "@/components/crm/enquiry-list";
import { EnquiryPreviewList } from "@/components/crm/enquiry-preview-list";
import { AutoSubmitSelect } from "@/components/crm/list-controls";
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
import {
  columnParam,
  enquiriesHref,
  enquiryListParams,
  ROW_CHOICES,
  valuesParam,
} from "@/lib/crm/query";
import { sources, stages } from "@/lib/crm/values";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Enquiries" };

const viewTabs: { id: EnquiryView; label: string; menuLabel: string; icon: typeof Globe }[] = [
  { id: "all", label: "All enquiries", menuLabel: "All", icon: Globe },
  { id: "mine", label: "My enquiries", menuLabel: "My enquiries", icon: User },
  { id: "team", label: "Team's enquiries", menuLabel: "Team's", icon: Users },
  { id: "unassigned", label: "Unassigned", menuLabel: "Unassigned", icon: UserX },
  { id: "deleted", label: "Deleted", menuLabel: "Deleted", icon: Trash2 },
];

const followUpChips: { id: FollowUpGroup; label: string; className: string; dot: string }[] = [
  { id: "today", label: "Today", className: "bg-crm-teal-soft text-crm-teal", dot: "bg-crm-teal" },
  {
    id: "pending",
    label: "Pending",
    className: "bg-crm-amber-soft text-crm-amber",
    dot: "bg-crm-amber",
  },
  { id: "overdue", label: "Overdue", className: "bg-crm-red-soft text-crm-red", dot: "bg-crm-red" },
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

const pill =
  "inline-flex h-[34px] items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold whitespace-nowrap hover:no-underline";
const pillCount = "rounded-full px-[7px] py-px text-[11.5px] font-bold";
const toolButton =
  "inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-[10px] border border-crm-line bg-canvas px-3 text-[13px] font-semibold whitespace-nowrap text-ink hover:bg-crm-hover [&::-webkit-details-marker]:hidden";

export default async function EnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  const user = await requireUser();
  const params = await searchParams;
  const { filter, page, pageSize, stageParam } = enquiryListParams(params, user.id);
  const db = await getDb();
  await ensureAllProducts(db, catalogLookup());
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
  const view = filter.view ?? "all";
  const deletedView = view === "deleted";
  const currentView = viewTabs.find((t) => t.id === view) ?? viewTabs[0]!;
  const ViewIcon = currentView.icon;
  const filtersOn =
    Boolean(filter.source || filter.owner || filter.waitingOnSuppliers) ||
    Boolean(filter.from || filter.to);
  const columnKeys = [...filterColumns.map(columnParam), ...filterColumns.map(valuesParam)];
  const query = new URLSearchParams(
    Object.entries(params).flatMap(([k, v]) => {
      const value = Array.isArray(v) ? v[0] : v;
      return value ? [[k, value]] : [];
    }),
  ).toString();
  const columnSearches = filterColumns.flatMap((c) => {
    const value = filter.columns?.[c];
    const list = filter.values?.[c];
    return [
      ...(value ? [{ column: c, key: columnParam(c), text: `contains “${value}”` }] : []),
      ...(list?.length
        ? [
            {
              column: c,
              key: valuesParam(c),
              text:
                list.length === 1
                  ? `is “${list[0]}”`
                  : `is one of ${list.length} (${list.slice(0, 2).join(", ")}${list.length > 2 ? "…" : ""})`,
            },
          ]
        : []),
    ];
  });
  const extraSort = columnSortLabel(filter.sort);
  const keep = (names: string[]) =>
    names.map((n) => {
      const v = params[n];
      const value = Array.isArray(v) ? v[0] : v;
      return value ? <input key={n} type="hidden" name={n} value={value} /> : null;
    });
  const listParams = [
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
  ];
  const pageHref = (n: number) => enquiriesHref(params, { page: n === 1 ? undefined : String(n) });
  const pageNumbers = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pages || Math.abs(n - page) <= 1,
  );
  const stagePills = [
    {
      id: "active",
      label: "Active",
      count: counts.active,
      href: enquiriesHref(params, { stage: undefined, fu: undefined }),
    },
    ...stages.map((s) => ({
      id: s.id as string,
      label: s.label,
      count: counts.byStage[s.id],
      href: enquiriesHref(params, { stage: s.id, fu: undefined }),
    })),
  ];

  const pager = pages > 1 && (
    <nav aria-label="Pages" className="flex items-center gap-1.5">
      <PageLink href={page > 1 ? pageHref(page - 1) : undefined} label="Previous page">
        ‹
      </PageLink>
      {pageNumbers.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - pageNumbers[i - 1]! > 1 && <span className="text-crm-muted">…</span>}
          <PageLink href={pageHref(n)} current={n === page} label={`Page ${n}`}>
            {n}
          </PageLink>
        </span>
      ))}
      <PageLink href={page < pages ? pageHref(page + 1) : undefined} label="Next page">
        ›
      </PageLink>
    </nav>
  );
  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-crm-line px-4 py-1.5">
      <form action="/admin/enquiries" className="flex items-center text-[13px] text-crm-muted">
        {keep(listParams)}
        <span>
          Showing {first}–{last} of {list.total}
          {deletedView ? " deleted" : ""} ·
        </span>
        <AutoSubmitSelect
          name="rows"
          value={String(pageSize)}
          label="Rows per page"
          className="[&_select]:h-9 [&_select]:px-1.5 [&_select]:font-bold"
        >
          {ROW_CHOICES.map((n) => (
            <option key={n} value={n}>
              {n} rows per page
            </option>
          ))}
        </AutoSubmitSelect>
      </form>
      {pager || (
        <span className="flex gap-1.5" aria-hidden="true">
          <PageLink label="Previous page">‹</PageLink>
          <PageLink label="Page 1" current>
            1
          </PageLink>
          <PageLink label="Next page">›</PageLink>
        </span>
      )}
    </div>
  );

  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Every enquiry from the website, email, phone and WhatsApp, fresh or referred by another business."
      />

      <form
        id="enquiry-export"
        method="get"
        action="/api/admin/enquiries/crm-export"
        className="hidden"
      >
        {keep(listParams)}
      </form>

      <div className="flex flex-wrap items-center gap-2.5">
        <details className="relative">
          <summary className={cn(toolButton, "h-[38px]")}>
            <ViewIcon aria-hidden="true" className="size-4 text-primary" />
            {currentView.label}
            <span className="font-medium text-crm-muted">({counts.views[view]})</span>
            <ChevronDown aria-hidden="true" className="size-3.5 text-crm-muted" />
          </summary>
          <nav
            aria-label="Whose enquiries"
            className="absolute left-0 z-40 mt-1 w-60 rounded-[12px] border border-crm-line bg-canvas p-1.5 shadow-lg"
          >
            {viewTabs.map((t) => {
              const on = view === t.id;
              const Icon = t.icon;
              return (
                <Link
                  key={t.id}
                  href={enquiriesHref(params, { who: t.id === "all" ? undefined : t.id })}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-semibold hover:no-underline",
                    on ? "bg-crm-blue-soft text-crm-navy" : "text-crm-body hover:bg-crm-hover",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4 text-primary" />
                  <span className="flex-1">{t.menuLabel}</span>
                  <span className="font-normal text-crm-muted">{counts.views[t.id]}</span>
                </Link>
              );
            })}
          </nav>
        </details>

        <form action="/admin/enquiries" className="min-w-[220px] flex-[1_1_260px]" role="search">
          {keep([
            "stage",
            "who",
            "fu",
            "source",
            "owner",
            "waiting",
            "date",
            "from",
            "to",
            "sort",
            "rows",
            ...columnKeys,
          ])}
          <label className="flex h-10 items-center gap-2.5 rounded-[10px] border border-crm-line bg-canvas px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
            <Search aria-hidden="true" className="size-4 shrink-0 text-crm-muted" />
            <span className="sr-only">Search enquiries</span>
            <input
              name="q"
              type="search"
              defaultValue={filter.query}
              placeholder="Search enquiry no., buyer, POC, product or email"
              className="min-w-0 flex-1 bg-transparent text-[13.5px] font-medium text-ink placeholder:font-normal placeholder:text-crm-muted focus:outline-none"
            />
          </label>
        </form>

        <details className="relative">
          <summary className={cn(toolButton, filtersOn && "border-primary text-primary")}>
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            Filter{filtersOn ? " · on" : ""}
          </summary>
          <form
            action="/admin/enquiries"
            className="absolute right-0 z-40 mt-1 grid w-72 gap-2.5 rounded-[12px] border border-crm-line bg-canvas p-3 shadow-lg"
          >
            {keep(["stage", "who", "fu", "q", "rows", ...columnKeys])}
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
                <input type="date" name="from" defaultValue={filter.from} className={field.input} />
              </label>
              <label>
                <span className={field.label}>To</span>
                <input type="date" name="to" defaultValue={filter.to} className={field.input} />
              </label>
            </div>
            <label>
              <span className={field.label}>Sort by</span>
              <select
                name="sort"
                defaultValue={filter.sort ?? "created_desc"}
                className={field.input}
              >
                {extraSort && <option value={filter.sort}>{extraSort}</option>}
                {sortOptions.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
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
                  sort: undefined,
                })}
                className={cn(btn.base, btn.outline, btn.small)}
              >
                Clear
              </Link>
            </div>
          </form>
        </details>

        <button
          type="submit"
          form="enquiry-export"
          aria-label="Export this list (CSV)"
          title="Export (CSV)"
          className={cn(toolButton, "w-10 justify-center px-0")}
        >
          <Upload aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <nav aria-label="Stages" className="flex flex-wrap gap-0.5">
          {stagePills.slice(0, 1).map((s) => {
            const on = stageParam === "active";
            return (
              <Link
                key={s.id}
                href={s.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  pill,
                  on
                    ? "border-crm-navy bg-crm-navy text-white"
                    : "border-transparent text-crm-body hover:bg-crm-hover",
                )}
              >
                {s.label}
                <span
                  className={cn(
                    pillCount,
                    on ? "bg-white/20 text-white" : "bg-crm-grey-soft text-crm-muted",
                  )}
                >
                  {s.count}
                </span>
              </Link>
            );
          })}
          <Link
            href="/admin/enquiries/potential"
            className={cn(pill, "border-transparent text-crm-body hover:bg-crm-hover")}
          >
            Potential New
            <span className={cn(pillCount, "bg-crm-grey-soft text-crm-muted")}>
              {mail.potential}
            </span>
          </Link>
          {stagePills.slice(1).map((s) => {
            const on = stageParam === s.id;
            return (
              <Link
                key={s.id}
                href={s.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  pill,
                  on
                    ? "border-crm-navy bg-crm-navy text-white"
                    : "border-transparent text-crm-body hover:bg-crm-hover",
                )}
              >
                {s.label}
                <span
                  className={cn(
                    pillCount,
                    on ? "bg-white/20 text-white" : "bg-crm-grey-soft text-crm-muted",
                  )}
                >
                  {s.count}
                </span>
              </Link>
            );
          })}
          {stageParam === "all" && (
            <span
              className={cn(pill, "border-crm-navy bg-crm-navy text-white")}
              aria-current="page"
            >
              All stages
            </span>
          )}
        </nav>
        {!deletedView && (
          <div className="flex flex-wrap gap-1.5" aria-label="Follow-ups">
            {followUpChips.map((c) => {
              const on = filter.followUp === c.id;
              return (
                <Link
                  key={c.id}
                  href={enquiriesHref(params, { fu: on ? undefined : c.id })}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12.5px] font-bold whitespace-nowrap hover:no-underline",
                    c.className,
                    on && "ring-2 ring-current",
                  )}
                >
                  <span aria-hidden="true" className={cn("size-[7px] rounded-full", c.dot)} />
                  {c.label} · {counts.followUps[c.id]}
                  <span className="sr-only">
                    {on ? " (showing, select to clear)" : " follow-ups"}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {columnSearches.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]" aria-label="Column searches">
          <span className="text-crm-muted">Searching columns:</span>
          {columnSearches.map((s) => (
            <Link
              key={s.key}
              href={enquiriesHref(params, { [s.key]: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full bg-crm-blue-soft px-3 py-1 font-semibold text-primary hover:no-underline"
            >
              {columnNames[s.column]} {s.text}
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

      {deletedView && (
        <p className="rounded-[10px] bg-crm-amber-soft px-[18px] py-2.5 text-[13px] text-crm-amber">
          Deleted enquiries are hidden everywhere else. Choose one, then More (⋯) → Restore to bring
          it back.
        </p>
      )}

      {list.rows.length === 0 ? (
        <Card>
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
        </Card>
      ) : (
        <>
          <div className="max-crm:hidden">
            <EnquiryPreviewList
              head={<PreviewHead query={query} />}
              rows={list.rows.map((e) => ({
                id: e.id,
                label: previewLabel(e),
                cells: previewCells(e, today),
              }))}
              panels={list.rows.map((e) => (
                <PreviewPanel key={e.id} e={e} today={today} />
              ))}
              footer={footer}
              columnCount={PREVIEW_COLUMN_COUNT}
            />
          </div>
          <Card className="overflow-hidden crm:hidden">
            <EnquiryCards rows={list.rows} today={today} />
            {footer}
          </Card>
        </>
      )}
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
    "flex h-[30px] min-w-[30px] items-center justify-center rounded-[8px] px-1.5 text-[13px] font-semibold hover:no-underline",
    current
      ? "bg-crm-navy text-white"
      : "border border-crm-line bg-canvas text-crm-body hover:bg-crm-hover",
  );
  if (!href)
    return (
      <span className={cn(cls, !current && "text-crm-muted/60")} aria-hidden="true">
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
