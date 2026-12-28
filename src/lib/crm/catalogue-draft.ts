import { catalogSource } from "@content/catalog";
import { joinSql, sql, type Db, type Query } from "@/lib/admin/db";
import {
  changedProductFields,
  cloneModel,
  modelFromSource,
  normaliseModelProduct,
  normaliseSegment,
  sameProduct,
  sameSegment,
  withRemovals,
  type CatalogModel,
  type ModelProduct,
} from "@/lib/catalog/model";
import type { SegmentData } from "@/lib/catalog/schema";

/**
 * Drafts for the website catalogue. Each edited category or ingredient is one row laid over the
 * published catalogue (the files this deployment was built from); `null` data means removed, and
 * the "order" row holds the category order. Rows that end up matching the published catalogue (an
 * edit undone by hand, or a publish that has gone live) are dropped whenever drafts are read.
 */

type Kind = "category" | "product" | "order";
interface DraftRow {
  kind: Kind;
  key: string;
  data: unknown;
  updatedBy: string;
  updatedAt: string;
}

let publishedModel: CatalogModel | undefined;
/** The catalogue this deployment serves (what the website shows once its latest build is live). */
export function publishedCatalogue(): CatalogModel {
  publishedModel ??= modelFromSource(catalogSource);
  return publishedModel;
}

const parse = (value: unknown) => (typeof value === "string" ? JSON.parse(value) : value);

async function readRows(db: Db): Promise<DraftRow[]> {
  const rows = await db.query(sql`
    SELECT kind, key, data, updated_by, updated_at FROM catalogue_drafts ORDER BY updated_at, key`);
  return rows.map((r) => ({
    kind: r.kind as Kind,
    key: String(r.key),
    data: r.data === null || r.data === undefined ? null : parse(r.data),
    updatedBy: String(r.updated_by ?? ""),
    updatedAt: new Date(r.updated_at as string).toISOString(),
  }));
}

export interface CatalogueChange {
  kind: "category" | "product" | "order";
  key: string;
  action: "added" | "changed" | "removed";
  name: string;
  /** For changed ingredients and categories: what changed. */
  fields: string[];
  updatedBy: string;
  updatedAt: string;
}

export interface CatalogueDraft {
  published: CatalogModel;
  /** The catalogue with every draft applied: what "Make it live" would publish. */
  model: CatalogModel;
  changes: CatalogueChange[];
  /** Draft state per ingredient slug and category id, for list labels. */
  productState: Map<string, "added" | "changed">;
  categoryState: Map<string, "added" | "changed">;
}

const SEGMENT_FIELDS: [keyof SegmentData, string][] = [
  ["name", "name"],
  ["label", "label"],
  ["listLabel", "list label"],
  ["shortLabel", "short label"],
  ["noun", "noun"],
  ["image", "image"],
  ["imageAlt", "image description"],
  ["icon", "icon"],
  ["description", "description"],
];

/** Applies draft rows to the published catalogue and lists the changes. */
export function applyDrafts(published: CatalogModel, rows: DraftRow[]) {
  const model = cloneModel(published);
  const changes: CatalogueChange[] = [];
  const stale: { kind: Kind; key: string }[] = [];
  const productState = new Map<string, "added" | "changed">();
  const categoryState = new Map<string, "added" | "changed">();
  const publishedOrder = published.segments.map((s) => s.id);
  let order: string[] | undefined;
  let orderRow: DraftRow | undefined;

  for (const row of rows) {
    if (row.kind === "order") {
      orderRow = row;
      order = Array.isArray(row.data) ? (row.data as string[]) : undefined;
      continue;
    }
    if (row.kind === "category") {
      const before = published.segments.find((s) => s.id === row.key);
      if (row.data === null) {
        if (!before) {
          stale.push(row);
          continue;
        }
        model.segments = model.segments.filter((s) => s.id !== row.key);
        changes.push(change(row, "removed", before.label, []));
        continue;
      }
      const segment = normaliseSegment(row.data);
      if (before && sameSegment(before, segment)) {
        stale.push(row);
        continue;
      }
      const at = model.segments.findIndex((s) => s.id === row.key);
      if (at >= 0) model.segments[at] = segment;
      else model.segments.push(segment);
      const fields = before
        ? SEGMENT_FIELDS.filter(([k]) => before[k] !== segment[k]).map(([, label]) => label)
        : [];
      categoryState.set(row.key, before ? "changed" : "added");
      changes.push(change(row, before ? "changed" : "added", segment.label, fields));
      continue;
    }
    const before = published.products.get(row.key);
    if (row.data === null) {
      if (!before) {
        stale.push(row);
        continue;
      }
      model.products.delete(row.key);
      changes.push(change(row, "removed", before.product.name, []));
      continue;
    }
    const item = normaliseModelProduct(row.data as ModelProduct);
    if (before && sameProduct(before, item)) {
      stale.push(row);
      continue;
    }
    model.products.set(row.key, item);
    productState.set(row.key, before ? "changed" : "added");
    changes.push(
      change(
        row,
        before ? "changed" : "added",
        item.product.name,
        before ? changedProductFields(before, item) : [],
      ),
    );
  }

  if (order) {
    const rank = new Map(order.map((id, i) => [id, i]));
    model.segments.sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity));
  }
  const finalOrder = model.segments.map((s) => s.id);
  const naturalOrder = [
    ...publishedOrder.filter((id) => finalOrder.includes(id)),
    ...finalOrder.filter((id) => !publishedOrder.includes(id)),
  ];
  if (orderRow) {
    if (finalOrder.join() === naturalOrder.join()) stale.push(orderRow);
    else changes.push(change(orderRow, "changed", "Category order", []));
  }
  // Links to removed ingredients would stop the website building; they go with the ingredient.
  for (const [slug, p] of model.products) {
    const links = p.product.formulatedWith.filter((s) => model.products.has(s));
    if (links.length !== p.product.formulatedWith.length)
      model.products.set(slug, { ...p, product: { ...p.product, formulatedWith: links } });
  }
  model.removed = withRemovals(published, model);
  return { model, changes, stale, productState, categoryState };
}

const change = (
  row: DraftRow,
  action: CatalogueChange["action"],
  name: string,
  fields: string[],
): CatalogueChange => ({
  kind: row.kind,
  key: row.key,
  action,
  name,
  fields,
  updatedBy: row.updatedBy,
  updatedAt: row.updatedAt,
});

/** The draft catalogue. Drops draft rows that no longer change anything. */
export async function loadDraft(
  db: Db,
  published: CatalogModel = publishedCatalogue(),
): Promise<CatalogueDraft> {
  const rows = await readRows(db);
  const { model, changes, stale, productState, categoryState } = applyDrafts(published, rows);
  if (stale.length > 0) {
    await db.batch(
      stale.map((s) => sql`DELETE FROM catalogue_drafts WHERE kind = ${s.kind} AND key = ${s.key}`),
    );
  }
  return { published, model, changes, productState, categoryState };
}

const upsert = (kind: Kind, key: string, data: unknown, actor: string): Query => sql`
  INSERT INTO catalogue_drafts (kind, key, data, updated_by, updated_at)
  VALUES (${kind}, ${key}, ${data === null ? null : JSON.stringify(data)}::jsonb, ${actor}, now())
  ON CONFLICT (kind, key) DO UPDATE
    SET data = EXCLUDED.data, updated_by = EXCLUDED.updated_by, updated_at = now()`;

export async function saveProductDraft(db: Db, slug: string, item: ModelProduct, actor: string) {
  await db.query(upsert("product", slug, normaliseModelProduct(item), actor));
}

/** Saves many ingredients at once (spreadsheet import). */
export async function saveProductDrafts(
  db: Db,
  items: { slug: string; item: ModelProduct }[],
  actor: string,
) {
  for (let i = 0; i < items.length; i += 200) {
    await db.batch(
      items
        .slice(i, i + 200)
        .map(({ slug, item }) => upsert("product", slug, normaliseModelProduct(item), actor)),
    );
  }
}

export async function removeProductDrafts(db: Db, slugs: string[], actor: string) {
  if (slugs.length === 0) return;
  const published = publishedCatalogue();
  await db.batch(
    slugs.map((slug) =>
      published.products.has(slug)
        ? upsert("product", slug, null, actor)
        : sql`DELETE FROM catalogue_drafts WHERE kind = 'product' AND key = ${slug}`,
    ),
  );
}

export async function saveCategoryDraft(db: Db, segment: SegmentData, actor: string) {
  await db.query(upsert("category", segment.id, normaliseSegment(segment), actor));
}

export async function removeCategoryDraft(db: Db, id: string, actor: string) {
  await db.query(
    publishedCatalogue().segments.some((s) => s.id === id)
      ? upsert("category", id, null, actor)
      : sql`DELETE FROM catalogue_drafts WHERE kind = 'category' AND key = ${id}`,
  );
}

export async function saveCategoryOrder(db: Db, ids: string[], actor: string) {
  await db.query(upsert("order", "segments", ids, actor));
}

/** Undoes the draft for one ingredient, category or the category order. */
export async function undoDraft(db: Db, kind: Kind, key: string) {
  await db.query(sql`DELETE FROM catalogue_drafts WHERE kind = ${kind} AND key = ${key}`);
}

export async function undoDrafts(db: Db, items: { kind: Kind; key: string }[]) {
  if (items.length === 0) return;
  await db.query(sql`
    DELETE FROM catalogue_drafts WHERE (kind, key) IN (${joinSql(
      items.map((i) => sql`(${i.kind}, ${i.key})`),
      ", ",
    )})`);
}

/* ---------- Publishing records ---------- */

export interface CataloguePublish {
  id: number;
  commitSha: string;
  status: "building" | "live" | "failed";
  summary: string;
  message: string;
  publishedBy: string;
  createdAt: string;
  finishedAt: string | null;
}

const toPublish = (r: Record<string, unknown>): CataloguePublish => ({
  id: Number(r.id),
  commitSha: String(r.commit_sha ?? ""),
  status: r.status as CataloguePublish["status"],
  summary: String(r.summary ?? ""),
  message: String(r.message ?? ""),
  publishedBy: String(r.published_by ?? ""),
  createdAt: new Date(r.created_at as string).toISOString(),
  finishedAt: r.finished_at ? new Date(r.finished_at as string).toISOString() : null,
});

export async function listPublishes(db: Db, limit = 10): Promise<CataloguePublish[]> {
  const rows = await db.query(
    sql`SELECT * FROM catalogue_publishes ORDER BY created_at DESC, id DESC LIMIT ${limit}`,
  );
  return rows.map(toPublish);
}

export async function recordPublish(
  db: Db,
  values: { commitSha: string; summary: string; publishedBy: string },
): Promise<CataloguePublish> {
  const [row] = await db.query(sql`
    INSERT INTO catalogue_publishes (commit_sha, status, summary, published_by)
    VALUES (${values.commitSha}, 'building', ${values.summary}, ${values.publishedBy})
    RETURNING *`);
  return toPublish(row!);
}

export async function finishPublish(db: Db, id: number, status: "live" | "failed", message = "") {
  await db.query(sql`
    UPDATE catalogue_publishes SET status = ${status}, message = ${message}, finished_at = now()
    WHERE id = ${id} AND status = 'building'`);
}

/** Short summary of a change list, e.g. "3 added, 2 changed, 1 removed". */
export function summariseChanges(changes: CatalogueChange[]): string {
  const count = (kind: CatalogueChange["kind"], action: CatalogueChange["action"]) =>
    changes.filter((c) => c.kind === kind && c.action === action).length;
  const parts: string[] = [];
  const ingredient = (n: number) => `${n} ingredient${n === 1 ? "" : "s"}`;
  const category = (n: number) => `${n} categor${n === 1 ? "y" : "ies"}`;
  for (const action of ["added", "changed", "removed"] as const) {
    const p = count("product", action);
    const c = count("category", action);
    if (p) parts.push(`${ingredient(p)} ${action}`);
    if (c) parts.push(`${category(c)} ${action}`);
  }
  if (changes.some((c) => c.kind === "order")) parts.push("category order changed");
  return parts.join(", ") || "no changes";
}
