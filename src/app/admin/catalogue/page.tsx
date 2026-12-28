import { ArrowDown, ArrowUp, FileSpreadsheet, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/crm/catalogue/auto-refresh";
import { PublishPanel } from "@/components/crm/catalogue/publish-panel";
import { SelectAll, SelectionBar } from "@/components/crm/catalogue/selection";
import { ActionButton } from "@/components/crm/crm-form";
import {
  btn,
  ButtonLink,
  Card,
  CardHeader,
  Chip,
  EmptyState,
  field,
  PageHeader,
  table,
} from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { loadDraft, summariseChanges, type CatalogueChange } from "@/lib/crm/catalogue-draft";
import { refreshPublishes } from "@/lib/crm/catalogue-live";
import { publishConfig } from "@/lib/crm/catalogue-publish";
import { dateTime } from "@/lib/crm/dates";
import { cn } from "@/lib/utils";
import {
  moveCategoryAction,
  removeIngredientsAction,
  undoChangeAction,
  undoSelectedAction,
} from "./actions";

const when = (iso: string) => dateTime(new Date(iso));

export const metadata: Metadata = { title: "Website catalogue" };

const PAGE = 50;
const TABS = [
  { id: "ingredients", label: "Ingredients" },
  { id: "categories", label: "Categories" },
  { id: "changes", label: "Unpublished changes" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, "");

export default async function CataloguePage({ searchParams }: PageProps<"/admin/catalogue">) {
  await requireUser();
  const params = await searchParams;
  const tab: Tab = TABS.some((t) => t.id === one(params.tab))
    ? (one(params.tab) as Tab)
    : "ingredients";
  const db = await getDb();
  const configured = Boolean(publishConfig());
  const publishes = await refreshPublishes(db);
  const draft = await loadDraft(db);
  const latest = publishes[0];
  const building = latest?.status === "building";

  const href = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      const value = one(v);
      if (value) next.set(k, value);
    }
    for (const [k, v] of Object.entries(changes)) {
      if (v === undefined) next.delete(k);
      else next.set(k, v);
    }
    const q = next.toString();
    return `/admin/catalogue${q ? `?${q}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Website catalogue"
        description="Categories and ingredients on the website. Edits are drafts until you make them live."
        actions={
          <PublishPanel
            changes={draft.changes.length}
            summary={summariseChanges(draft.changes)}
            blocked={building}
          />
        }
      />

      {!configured && (
        <p className="rounded-[10px] border border-crm-amber-edge/50 bg-crm-amber-soft px-3 py-2 text-sm text-ink">
          Publishing is not set up yet. You can edit and save drafts; “Make it live on website”
          works once GITHUB_TOKEN is added in Vercel.
        </p>
      )}
      {latest && <PublishStatus publish={latest} />}
      {building && <AutoRefresh seconds={20} />}

      <nav
        aria-label="Catalogue sections"
        className="flex flex-wrap gap-1 border-b border-crm-line"
      >
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={href({ tab: t.id === "ingredients" ? undefined : t.id, page: undefined })}
            aria-current={tab === t.id ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-semibold",
              tab === t.id
                ? "border-primary text-primary"
                : "border-transparent text-crm-muted hover:text-primary",
            )}
          >
            {t.label}
            {t.id === "changes" && draft.changes.length > 0 && ` (${draft.changes.length})`}
          </Link>
        ))}
        <Link
          href="/admin/catalogue/import"
          className="-mb-px ml-auto inline-flex items-center gap-1.5 border-b-2 border-transparent px-3 py-2 text-sm font-semibold text-crm-muted hover:text-primary"
        >
          <FileSpreadsheet className="size-4" aria-hidden="true" /> Excel download and upload
        </Link>
      </nav>

      {tab === "ingredients" && <Ingredients draft={draft} params={params} href={href} />}
      {tab === "categories" && <Categories draft={draft} />}
      {tab === "changes" && <Changes changes={draft.changes} publishes={publishes} />}
    </div>
  );
}

function PublishStatus({
  publish,
}: {
  publish: Awaited<ReturnType<typeof refreshPublishes>>[number];
}) {
  const at = when(publish.createdAt);
  if (publish.status === "building")
    return (
      <p
        role="status"
        className="rounded-[10px] border border-crm-outline bg-crm-blue-soft px-3 py-2 text-sm text-ink"
      >
        <span className="font-semibold">Going live:</span> {publish.summary} (published by{" "}
        {publish.publishedBy}, {at}). The website updates in about 3 minutes; this page checks by
        itself.
      </p>
    );
  if (publish.status === "failed")
    return (
      <p
        role="alert"
        className="rounded-[10px] border border-crm-red/30 bg-crm-red-soft px-3 py-2 text-sm text-ink"
      >
        <span className="font-semibold">The last update did not go live.</span> {publish.message}
      </p>
    );
  return (
    <p className="text-sm text-crm-muted">
      Last made live {at} by {publish.publishedBy}: {publish.summary}.
    </p>
  );
}

function stateChip(state: "added" | "changed" | undefined) {
  if (state === "added") return <Chip tone="green">New, not live</Chip>;
  if (state === "changed") return <Chip tone="amber">Edited, not live</Chip>;
  return null;
}

function Ingredients({
  draft,
  params,
  href,
}: {
  draft: Awaited<ReturnType<typeof loadDraft>>;
  params: Record<string, string | string[] | undefined>;
  href: (changes: Record<string, string | undefined>) => string;
}) {
  const q = one(params.q)?.slice(0, 120);
  const category = draft.model.segments.some((s) => s.id === one(params.category))
    ? one(params.category)
    : undefined;
  const status = one(params.status);
  const labels = new Map(draft.model.segments.map((s) => [s.id, s.label]));
  const terms = q ? norm(q) : "";
  const rows = [...draft.model.products.values()]
    .filter((p) => !category || p.category === category)
    .filter((p) => (status === "draft" ? draft.productState.has(p.product.slug) : true))
    .filter(
      (p) =>
        !terms ||
        [
          p.product.name,
          p.product.inci ?? "",
          p.product.cas ?? "",
          ...p.publicNames,
          ...p.crmNames,
        ].some((v) => norm(v).includes(terms)),
    )
    .sort((a, b) => a.product.name.localeCompare(b.product.name));
  const page = Math.max(1, Math.min(500, Number(one(params.page)) || 1));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);
  const removedCount = draft.changes.filter(
    (c) => c.kind === "product" && c.action === "removed",
  ).length;

  return (
    <>
      <Card as="div" className="p-4">
        <form method="get" action="/admin/catalogue" className="flex flex-wrap items-end gap-3">
          <label className="min-w-52 flex-[2_1_220px]">
            <span className={field.label}>Search</span>
            <input
              name="q"
              defaultValue={q}
              className={field.input}
              placeholder="Name, INCI, CAS or other name"
            />
          </label>
          <label className="min-w-44 flex-1">
            <span className={field.label}>Category</span>
            <select name="category" defaultValue={category ?? ""} className={field.input}>
              <option value="">All categories</option>
              {draft.model.segments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-40 flex-1">
            <span className={field.label}>Show</span>
            <select name="status" defaultValue={status ?? ""} className={field.input}>
              <option value="">All ingredients</option>
              <option value="draft">New or edited, not live</option>
            </select>
          </label>
          <button type="submit" className={cn(btn.base, btn.primary)}>
            Apply
          </button>
          <Link href="/admin/catalogue" className={cn(btn.base, btn.quiet)}>
            Clear
          </Link>
        </form>
      </Card>

      <Card aria-labelledby="catalogue-list">
        <CardHeader
          id="catalogue-list"
          title={`${rows.length} ingredient${rows.length === 1 ? "" : "s"}`}
          action={
            <ButtonLink href="/admin/catalogue/ingredients/new" tone="primary" small>
              <Plus className="size-4" aria-hidden="true" /> Add ingredient
            </ButtonLink>
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-crm-row px-[18px] py-2.5">
          <SelectionBar
            formId="remove-ingredients"
            action={removeIngredientsAction}
            verb="Remove selected"
            noun={["ingredient", "ingredients"]}
            confirmText={[
              "Remove {n} ingredient from the website at the next publish?",
              "Remove {n} ingredients from the website at the next publish?",
            ]}
          />
          {removedCount > 0 && (
            <Link
              href={href({ tab: "changes" })}
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              {removedCount} marked for removal
            </Link>
          )}
        </div>
        {shown.length === 0 ? (
          <EmptyState title="No ingredients match">
            Try a shorter search or clear the filters.
          </EmptyState>
        ) : (
          <div className={table.wrap}>
            <table className={table.table}>
              <thead>
                <tr className={table.headRow}>
                  <th className={cn(table.th, "w-10")}>
                    <SelectAll formId="remove-ingredients" label="Select all on this page" />
                  </th>
                  <th className={table.th}>Ingredient</th>
                  <th className={table.th}>Category</th>
                  <th className={table.th}>INCI / CAS</th>
                  <th className={table.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.product.slug} className={table.row}>
                    <td className={table.td}>
                      <input
                        type="checkbox"
                        name="slug"
                        value={p.product.slug}
                        form="remove-ingredients"
                        aria-label={`Select ${p.product.name}`}
                        className="size-4"
                      />
                    </td>
                    <td className={table.td}>
                      <Link
                        href={`/admin/catalogue/ingredients/${p.product.slug}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {p.product.name}
                      </Link>
                      {p.publicNames.length > 0 && (
                        <span className="block text-xs text-crm-muted">
                          Also known as {p.publicNames.join(", ")}
                        </span>
                      )}
                    </td>
                    <td className={table.td}>{labels.get(p.category) ?? p.category}</td>
                    <td className={cn(table.td, "text-crm-muted")}>
                      {[p.product.inci, p.product.cas].filter(Boolean).join(" · ") || "–"}
                    </td>
                    <td className={table.td}>
                      {stateChip(draft.productState.get(p.product.slug)) ?? (
                        <span className="text-crm-muted">Live</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && (
          <nav
            aria-label="Pages"
            className="flex items-center justify-between border-t border-crm-row px-[18px] py-3 text-sm"
          >
            {page > 1 ? (
              <Link href={href({ page: String(page - 1) })} className="font-semibold text-primary">
                ← Previous
              </Link>
            ) : (
              <span />
            )}
            <span className="text-crm-muted">
              Page {page} of {pages}
            </span>
            {page < pages ? (
              <Link href={href({ page: String(page + 1) })} className="font-semibold text-primary">
                Next →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </Card>
    </>
  );
}

function Categories({ draft }: { draft: Awaited<ReturnType<typeof loadDraft>> }) {
  const counts = new Map<string, number>();
  for (const p of draft.model.products.values())
    counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  const ids = draft.model.segments.map((s) => s.id);
  return (
    <Card aria-labelledby="category-list">
      <CardHeader
        id="category-list"
        title={`${ids.length} categor${ids.length === 1 ? "y" : "ies"}`}
        action={
          <ButtonLink href="/admin/catalogue/categories/new" tone="primary" small>
            <Plus className="size-4" aria-hidden="true" /> Add category
          </ButtonLink>
        }
      />
      <p className="px-[18px] pb-3 text-[13px] text-crm-muted">
        Shown on the website in this order. A category can be removed once it has no ingredients.
      </p>
      <div className={table.wrap}>
        <table className={table.table}>
          <thead>
            <tr className={table.headRow}>
              <th className={cn(table.th, "w-24")}>Order</th>
              <th className={table.th}>Category</th>
              <th className={table.th}>Ingredients</th>
              <th className={table.th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {draft.model.segments.map((s, i) => (
              <tr key={s.id} className={table.row}>
                <td className={table.td}>
                  <div className="flex gap-1">
                    {i > 0 && (
                      <ActionButton
                        action={moveCategoryAction}
                        fields={{ id: s.id, direction: "up" }}
                        className={cn(btn.base, btn.small, btn.quiet, "px-2")}
                        title={`Move ${s.label} up`}
                      >
                        <ArrowUp className="size-4" aria-hidden="true" />
                        <span className="sr-only">Move {s.label} up</span>
                      </ActionButton>
                    )}
                    {i < ids.length - 1 && (
                      <ActionButton
                        action={moveCategoryAction}
                        fields={{ id: s.id, direction: "down" }}
                        className={cn(btn.base, btn.small, btn.quiet, "px-2")}
                        title={`Move ${s.label} down`}
                      >
                        <ArrowDown className="size-4" aria-hidden="true" />
                        <span className="sr-only">Move {s.label} down</span>
                      </ActionButton>
                    )}
                  </div>
                </td>
                <td className={table.td}>
                  <Link
                    href={`/admin/catalogue/categories/${s.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {s.label}
                  </Link>
                  <span className="block text-xs text-crm-muted">{s.name}</span>
                </td>
                <td className={table.td}>
                  <Link
                    href={`/admin/catalogue?category=${s.id}`}
                    className="text-primary hover:underline"
                  >
                    {counts.get(s.id) ?? 0}
                  </Link>
                </td>
                <td className={table.td}>
                  {stateChip(draft.categoryState.get(s.id)) ?? (
                    <span className="text-crm-muted">Live</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const ACTION_LABEL: Record<CatalogueChange["action"], string> = {
  added: "Added",
  changed: "Changed",
  removed: "Removed",
};
const ACTION_TONE = { added: "green", changed: "amber", removed: "red" } as const;

function changeLink(c: CatalogueChange) {
  if (c.action === "removed" || c.kind === "order")
    return <span className="font-semibold text-ink">{c.name}</span>;
  return (
    <Link
      href={
        c.kind === "product"
          ? `/admin/catalogue/ingredients/${c.key}`
          : `/admin/catalogue/categories/${c.key}`
      }
      className="font-semibold text-primary hover:underline"
    >
      {c.name}
    </Link>
  );
}

function Changes({
  changes,
  publishes,
}: {
  changes: CatalogueChange[];
  publishes: Awaited<ReturnType<typeof refreshPublishes>>;
}) {
  return (
    <>
      <Card aria-labelledby="change-list">
        <CardHeader
          id="change-list"
          title={`${changes.length} unpublished change${changes.length === 1 ? "" : "s"}`}
        />
        {changes.length === 0 ? (
          <EmptyState title="No unpublished changes">
            The website shows the catalogue as it is here.
          </EmptyState>
        ) : (
          <>
            <div className="border-t border-crm-row px-[18px] py-2.5">
              <SelectionBar
                formId="undo-changes"
                action={undoSelectedAction}
                verb="Undo selected"
                noun={["change", "changes"]}
                tone="outline"
                confirmText={[
                  "Undo {n} change? The live version is kept.",
                  "Undo {n} changes? The live version is kept.",
                ]}
              />
            </div>
            <div className={table.wrap}>
              <table className={table.table}>
                <thead>
                  <tr className={table.headRow}>
                    <th className={cn(table.th, "w-10")}>
                      <SelectAll formId="undo-changes" label="Select all changes" />
                    </th>
                    <th className={table.th}>Change</th>
                    <th className={table.th}>What</th>
                    <th className={table.th}>By</th>
                    <th className={table.th}>
                      <span className="sr-only">Undo</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {changes.map((c) => (
                    <tr key={`${c.kind}:${c.key}`} className={table.row}>
                      <td className={table.td}>
                        <input
                          type="checkbox"
                          name="change"
                          value={`${c.kind}:${c.key}`}
                          form="undo-changes"
                          aria-label={`Select change to ${c.name}`}
                          className="size-4"
                        />
                      </td>
                      <td className={table.td}>
                        <Chip tone={ACTION_TONE[c.action]}>{ACTION_LABEL[c.action]}</Chip>
                        <span className="ml-2 text-xs text-crm-muted">
                          {c.kind === "product"
                            ? "Ingredient"
                            : c.kind === "category"
                              ? "Category"
                              : ""}
                        </span>
                      </td>
                      <td className={table.td}>
                        {changeLink(c)}
                        {c.fields.length > 0 && (
                          <span className="block text-xs text-crm-muted">
                            Changed: {c.fields.join(", ")}
                          </span>
                        )}
                      </td>
                      <td className={cn(table.td, "text-crm-muted")}>
                        {c.updatedBy}
                        <span className="block text-xs">{when(c.updatedAt)}</span>
                      </td>
                      <td className={cn(table.td, "text-right")}>
                        <ActionButton
                          action={undoChangeAction}
                          fields={{ kind: c.kind, key: c.key }}
                          className={cn(btn.base, btn.small, btn.quiet)}
                          pendingLabel="Undoing…"
                        >
                          Undo
                        </ActionButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <Card aria-labelledby="publish-history">
        <CardHeader id="publish-history" title="Publishing history" />
        {publishes.length === 0 ? (
          <EmptyState title="Nothing published from the CRM yet" />
        ) : (
          <ul className="divide-y divide-crm-row border-t border-crm-row text-sm">
            {publishes.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-baseline justify-between gap-2 px-[18px] py-3"
              >
                <span>
                  <span className="font-semibold text-ink">{p.summary}</span>
                  <span className="text-crm-muted">
                    {" "}
                    · {p.publishedBy} · {when(p.createdAt)}
                  </span>
                </span>
                <Chip tone={p.status === "live" ? "green" : p.status === "failed" ? "red" : "blue"}>
                  {p.status === "live"
                    ? "Live"
                    : p.status === "failed"
                      ? "Did not go live"
                      : "Going live"}
                </Chip>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="text-xs text-crm-muted">
        After a publish, the old web address of a removed ingredient forwards to its category page.
      </p>
    </>
  );
}
