import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/crm/crm-form";
import { btn, Card, CardHeader, Chip, PageHeader } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { loadDraft } from "@/lib/crm/catalogue-draft";
import { cn } from "@/lib/utils";
import { removeCategoryAction, undoChangeAction } from "../../actions";
import { CategoryForm } from "../../_parts/category-form";

export const metadata: Metadata = { title: "Edit category" };

export default async function EditCategoryPage({
  params,
  searchParams,
}: PageProps<"/admin/catalogue/categories/[id]">) {
  await requireUser();
  const { id } = await params;
  const saved = (await searchParams).saved === "1";
  const draft = await loadDraft(await getDb());
  const segment = draft.model.segments.find((s) => s.id === id);
  if (!segment) notFound();
  const state = draft.categoryState.get(id);
  const count = [...draft.model.products.values()].filter((p) => p.category === id).length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={segment.label}
        crumbs={[{ href: "/admin/catalogue?tab=categories", label: "Website catalogue" }]}
      />
      {saved && (
        <p
          role="status"
          className="rounded-[10px] border border-crm-green/30 bg-crm-green-soft px-3 py-2 text-sm text-ink"
        >
          Saved as a draft. It goes on the website with the next publish.
        </p>
      )}
      <div className="grid items-start gap-5 crm:grid-cols-[minmax(0,1fr)_300px]">
        <Card as="div" className="p-5">
          <CategoryForm segment={segment} />
        </Card>
        <Card as="aside" aria-labelledby="category-side">
          <CardHeader id="category-side" title="On the website" />
          <div className="flex flex-col gap-3 px-[18px] pb-[18px] text-sm">
            <p>
              {state === "added" ? (
                <Chip tone="green">New, not live</Chip>
              ) : state === "changed" ? (
                <Chip tone="amber">Edited, not live</Chip>
              ) : (
                <Chip tone="grey">Live</Chip>
              )}
            </p>
            <Link href={`/admin/catalogue?category=${id}`} className="text-primary hover:underline">
              {count} ingredient{count === 1 ? "" : "s"} in this category
            </Link>
            {state && (
              <ActionButton
                action={undoChangeAction}
                fields={{ kind: "category", key: id }}
                className={cn(btn.base, btn.small, btn.outline)}
                pendingLabel="Undoing…"
              >
                {state === "added" ? "Discard this new category" : "Undo my changes"}
              </ActionButton>
            )}
            {count === 0 ? (
              <ActionButton
                action={removeCategoryAction}
                fields={{ id }}
                className={cn(btn.base, btn.small, btn.danger)}
                pendingLabel="Removing…"
              >
                Remove category
              </ActionButton>
            ) : (
              <p className="text-xs text-crm-muted">
                To remove this category, first move or remove its ingredients.
              </p>
            )}
            <p className="text-xs text-crm-muted">Web address: /ingredients/{id}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
