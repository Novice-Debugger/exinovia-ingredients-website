import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/crm/crm-form";
import { btn, Card, CardHeader, Chip, PageHeader } from "@/components/crm/ui";
import { getDb } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { productHref } from "@/lib/catalog/links";
import { loadDraft } from "@/lib/crm/catalogue-draft";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";
import { removeIngredientAction, undoChangeAction } from "../../actions";
import { IngredientForm } from "../../_parts/ingredient-form";

export const metadata: Metadata = { title: "Edit ingredient" };

export default async function EditIngredientPage({
  params,
  searchParams,
}: PageProps<"/admin/catalogue/ingredients/[slug]">) {
  await requireUser();
  const { slug } = await params;
  const saved = (await searchParams).saved === "1";
  const draft = await loadDraft(await getDb());
  const item = draft.model.products.get(slug);
  const published = draft.published.products.get(slug);
  const removed = !item && published;
  if (!item && !removed) notFound();
  const state = draft.productState.get(slug);
  const live = published
    ? `${siteConfig.url}${productHref({ slug, category: published.category })}`
    : undefined;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={(item ?? published)!.product.name}
        crumbs={[{ href: "/admin/catalogue", label: "Website catalogue" }]}
        description={
          state === "added"
            ? "New: not on the website until the next publish."
            : state === "changed"
              ? "Edited: the website shows the previous version until the next publish."
              : removed
                ? "Marked for removal: it leaves the website at the next publish."
                : "On the website as shown."
        }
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
          {item ? (
            <IngredientForm model={draft.model} item={item} />
          ) : (
            <p className="text-sm text-crm-muted">
              This ingredient is marked for removal. Undo the removal to edit it.
            </p>
          )}
        </Card>
        <Card as="aside" aria-labelledby="ingredient-side">
          <CardHeader id="ingredient-side" title="On the website" />
          <div className="flex flex-col gap-3 px-[18px] pb-[18px] text-sm">
            <p>
              {state === "added" ? (
                <Chip tone="green">New, not live</Chip>
              ) : state === "changed" ? (
                <Chip tone="amber">Edited, not live</Chip>
              ) : removed ? (
                <Chip tone="red">Marked for removal</Chip>
              ) : (
                <Chip tone="grey">Live</Chip>
              )}
            </p>
            {live && (
              <a
                href={live}
                target="_blank"
                rel="noreferrer"
                className="break-all text-primary hover:underline"
              >
                View the live page
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            {(state || removed) && (
              <ActionButton
                action={undoChangeAction}
                fields={{ kind: "product", key: slug }}
                className={cn(btn.base, btn.small, btn.outline)}
                pendingLabel="Undoing…"
              >
                {state === "added"
                  ? "Discard this new ingredient"
                  : removed
                    ? "Undo removal"
                    : "Undo my changes"}
              </ActionButton>
            )}
            {item && state !== "added" && (
              <ActionButton
                action={removeIngredientAction}
                fields={{ slug }}
                className={cn(btn.base, btn.small, btn.danger)}
                pendingLabel="Removing…"
              >
                Remove from website
              </ActionButton>
            )}
            <p className="text-xs text-crm-muted">
              Web address: /ingredients/{(item ?? published)!.category}/{slug}. The last part stays
              the same when the name changes.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
