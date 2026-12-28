"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/admin/action-form";
import { getDb, sql } from "@/lib/admin/db";
import { requireUser } from "@/lib/admin/session";
import { ImportFileError, readSpreadsheet } from "@/lib/admin/supplier-import";
import { CATEGORY_IMAGES } from "@/lib/catalog/image-choices";
import { uniqueSlug, type ModelProduct } from "@/lib/catalog/model";
import { productSchema, segmentSchema, type SegmentData } from "@/lib/catalog/schema";
import {
  loadDraft,
  removeCategoryDraft,
  removeProductDrafts,
  saveCategoryDraft,
  saveCategoryOrder,
  saveProductDraft,
  saveProductDrafts,
  undoDraft,
  undoDrafts,
} from "@/lib/crm/catalogue-draft";
import { publishCatalogue } from "@/lib/crm/catalogue-live";
import {
  CatalogueSheetError,
  parseCatalogueSheet,
  specSplit,
  type ParsedCatalogueSheet,
} from "@/lib/crm/catalogue-sheet";
import { formParagraph, formText } from "@/lib/crm/form-values";
import { iconNames } from "@/components/ui/icon";

/*
 * Website catalogue editing. Every signed-in team member may edit and publish (decided with the
 * owner). Edits are drafts until "Make it live on website".
 */

const fail = (message: string): FormState => ({ ok: false, message });
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const lines = (data: FormData, name: string, max = 8000) =>
  formParagraph(data, name, max)
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter(Boolean);

/* ---------- Ingredients ---------- */

export async function saveIngredientAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const original = formText(data, "slug", 120);
  if (original && !SLUG.test(original)) return fail("This ingredient is no longer here.");
  const db = await getDb();
  const { model } = await loadDraft(db);
  const existing = original ? model.products.get(original) : undefined;
  if (original && !existing) return fail("This ingredient is no longer in the catalogue.");

  const name = formText(data, "name", 200);
  if (!name) return fail("Enter the ingredient's name.");
  const category = formText(data, "category", 80);
  if (!model.segments.some((s) => s.id === category)) return fail("Choose a category.");
  const duplicate = [...model.products.values()].find(
    (p) => p.product.slug !== original && p.product.name.toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) return fail(`“${duplicate.product.name}” is already in the catalogue.`);

  const industryIds = new Set(model.industries.map((i) => i.id));
  const ticked = new Set(data.getAll("industries").map(String));
  // Keep the saved order, so re-saving without changes does not count as an edit.
  const saved = existing?.product.industries ?? [];
  const industries = [
    ...saved.filter((id) => ticked.has(id)),
    ...[...industryIds].filter((id) => ticked.has(id) && !saved.includes(id)),
  ];

  const specifications: { label: string; value: string }[] = [];
  for (const line of formParagraph(data, "specifications", 8000).split("\n")) {
    if (!line.trim()) continue;
    const at = specSplit(line);
    if (at <= 0 || !line.slice(at + 1).trim())
      return fail(`Write each specification as “Label: Value” (check “${line.trim()}”).`);
    specifications.push({ label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() });
  }

  const optionLabel = formText(data, "optionLabel", 60);
  const optionValues = [
    ...new Map(lines(data, "optionValues", 2000).map((v) => [v.toLowerCase(), v])).values(),
  ];
  if (Boolean(optionLabel) !== optionValues.length > 0)
    return fail("Pack options need both a name (for example “Pack size”) and at least one value.");

  const byName = new Map(
    [...model.products.values()].map((p) => [p.product.name.toLowerCase(), p.product.slug]),
  );
  const formulatedWith: string[] = [];
  for (const entry of lines(data, "formulatedWith", 4000)) {
    const slug = model.products.has(entry.toLowerCase())
      ? entry.toLowerCase()
      : byName.get(entry.toLowerCase());
    if (!slug || slug === original)
      return fail(`“Formulated with”: “${entry}” is not an ingredient in the catalogue.`);
    if (!formulatedWith.includes(slug)) formulatedWith.push(slug);
  }

  const slug = existing?.product.slug ?? uniqueSlug(name, (s) => model.products.has(s));
  const product = productSchema.safeParse({
    slug,
    name,
    inci: formText(data, "inci", 300) || undefined,
    cas: formText(data, "cas", 120) || undefined,
    form: formText(data, "form", 60) || undefined,
    options: optionLabel ? { label: optionLabel, values: optionValues } : undefined,
    industries,
    uses: lines(data, "uses"),
    specifications,
    formulatedWith,
    alsoUsedWith: lines(data, "alsoUsedWith"),
  });
  if (!product.success) return fail("Some details could not be saved. Check the fields.");
  const item: ModelProduct = {
    category,
    product: product.data,
    publicNames: lines(data, "publicNames", 2000),
    crmNames: lines(data, "crmNames", 2000),
  };
  await saveProductDraft(db, slug, item, user.name);
  if (!existing) redirect(`/admin/catalogue/ingredients/${slug}?saved=1`);
  refresh();
  return { ok: true, message: "Saved as a draft. It goes on the website with the next publish." };
}

export async function removeIngredientsAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const slugs = [...new Set(data.getAll("slug").map(String))].filter((s) => SLUG.test(s));
  if (slugs.length === 0) return fail("Tick the ingredients to remove first.");
  const db = await getDb();
  const { model } = await loadDraft(db);
  const present = slugs.filter((s) => model.products.has(s));
  await removeProductDrafts(db, present, user.name);
  refresh();
  const n = present.length;
  return {
    ok: true,
    message: `${n} ingredient${n === 1 ? "" : "s"} marked for removal. ${
      n === 1 ? "It stays" : "They stay"
    } on the website until the next publish.`,
  };
}

export async function removeIngredientAction(state: FormState, data: FormData) {
  const result = await removeIngredientsAction(state, data);
  if (result.ok) redirect("/admin/catalogue?removed=1");
  return result;
}

/* ---------- Undo ---------- */

const KINDS = ["category", "product", "order"] as const;
type Kind = (typeof KINDS)[number];

export async function undoChangeAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const kind = formText(data, "kind", 20) as Kind;
  const key = formText(data, "key", 120);
  if (!KINDS.includes(kind) || !key) return fail("This change is no longer here.");
  const db = await getDb();
  await undoDraft(db, kind, key);
  refresh();
  return { ok: true, message: "Change undone." };
}

export async function undoSelectedAction(_: FormState, data: FormData): Promise<FormState> {
  await requireUser();
  const items = data
    .getAll("change")
    .map(String)
    .map((v) => {
      const at = v.indexOf(":");
      return { kind: v.slice(0, at) as Kind, key: v.slice(at + 1) };
    })
    .filter((i) => KINDS.includes(i.kind) && i.key);
  if (items.length === 0) return fail("Tick the changes to undo first.");
  const db = await getDb();
  await undoDrafts(db, items);
  refresh();
  return { ok: true, message: `${items.length} change${items.length === 1 ? "" : "s"} undone.` };
}

/* ---------- Categories ---------- */

export async function saveCategoryAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const original = formText(data, "id", 80);
  const db = await getDb();
  const { model } = await loadDraft(db);
  const existing = original ? model.segments.find((s) => s.id === original) : undefined;
  if (original && !existing) return fail("This category is no longer in the catalogue.");

  const label = formText(data, "label", 80);
  if (!label) return fail("Enter the category's label (for example “Herbal extracts”).");
  const name = formText(data, "name", 120) || label;
  const image = formText(data, "image", 200);
  if (!CATEGORY_IMAGES.includes(image) && image !== existing?.image)
    return fail("Choose an image.");
  const icon = formText(data, "icon", 60);
  if (!iconNames.includes(icon)) return fail("Choose an icon.");
  const description = formParagraph(data, "description", 600).replace(/\n+/g, " ");
  if (!description) return fail("Enter a short description.");
  const id =
    existing?.id ??
    uniqueSlug(
      label,
      (s) => model.segments.some((x) => x.id === s) || model.removed.categories.includes(s),
    );
  const segment = segmentSchema.safeParse({
    id,
    name,
    label,
    listLabel: formText(data, "listLabel", 80) || undefined,
    shortLabel: formText(data, "shortLabel", 40) || label,
    noun: formText(data, "noun", 80) || "an ingredient",
    image,
    imageAlt: formText(data, "imageAlt", 160) || label,
    icon,
    description,
  } satisfies SegmentData);
  if (!segment.success) return fail("Some details could not be saved. Check the fields.");
  await saveCategoryDraft(db, segment.data, user.name);
  if (!existing) redirect(`/admin/catalogue/categories/${id}?saved=1`);
  refresh();
  return { ok: true, message: "Saved as a draft. It goes on the website with the next publish." };
}

export async function removeCategoryAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = formText(data, "id", 80);
  const db = await getDb();
  const { model } = await loadDraft(db);
  if (!model.segments.some((s) => s.id === id)) return fail("This category is no longer here.");
  const count = [...model.products.values()].filter((p) => p.category === id).length;
  if (count > 0)
    return fail(
      `This category still has ${count} ingredient${count === 1 ? "" : "s"}. Move or remove ${
        count === 1 ? "it" : "them"
      } first.`,
    );
  if (model.segments.length === 1) return fail("The catalogue needs at least one category.");
  await removeCategoryDraft(db, id, user.name);
  redirect("/admin/catalogue?tab=categories");
}

export async function moveCategoryAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = formText(data, "id", 80);
  const direction = formText(data, "direction", 10) === "up" ? -1 : 1;
  const db = await getDb();
  const { model } = await loadDraft(db);
  const ids = model.segments.map((s) => s.id);
  const at = ids.indexOf(id);
  const to = at + direction;
  if (at < 0 || to < 0 || to >= ids.length) return fail("This category cannot move further.");
  [ids[at], ids[to]] = [ids[to]!, ids[at]!];
  await saveCategoryOrder(db, ids, user.name);
  refresh();
  return { ok: true, message: "Order saved as a draft." };
}

/* ---------- Spreadsheet ---------- */

const MAX_IMPORT_BYTES = 3.5 * 1024 * 1024;

export interface CatalogueImportCheck extends FormState {
  id?: string;
  fileName?: string;
  sheet?: string;
  dataRows?: number;
  added?: number;
  updated?: number;
  unchanged?: number;
  columns?: { header: string; field: string }[];
  ignoredColumns?: string[];
  problems?: string[];
  sample?: { name: string; action: "add" | "update"; fields: string[] }[];
}

export async function checkCatalogueImportAction(
  _: CatalogueImportCheck,
  data: FormData,
): Promise<CatalogueImportCheck> {
  const user = await requireUser();
  const file = data.get("file");
  if (!(file instanceof File) || file.size === 0)
    return { ok: false, message: "Choose a spreadsheet to check." };
  if (file.size > MAX_IMPORT_BYTES)
    return { ok: false, message: "The file is larger than 3.5 MB. Split it into smaller files." };
  const db = await getDb();
  const { model } = await loadDraft(db);
  let parsed: ParsedCatalogueSheet;
  try {
    parsed = parseCatalogueSheet(
      readSpreadsheet(file.name, new Uint8Array(await file.arrayBuffer())),
      model,
    );
  } catch (error) {
    if (error instanceof ImportFileError || error instanceof CatalogueSheetError)
      return { ok: false, message: error.message };
    throw error;
  }
  const result = {
    fileName: file.name,
    sheet: parsed.sheet,
    dataRows: parsed.dataRows,
    added: parsed.changes.filter((c) => c.action === "add").length,
    updated: parsed.changes.filter((c) => c.action === "update").length,
    unchanged: parsed.unchanged,
    columns: parsed.columns,
    ignoredColumns: parsed.ignoredColumns,
    problems: parsed.problems.slice(0, 200),
    sample: parsed.changes.slice(0, 15).map((c) => ({
      name: c.name,
      action: c.action,
      fields: c.fields,
    })),
  };
  if (parsed.changes.length === 0)
    return {
      ok: false,
      message:
        parsed.dataRows === 0
          ? "No ingredients were found in this file."
          : "Nothing in this file differs from the catalogue.",
      ...result,
    };
  const id = randomBytes(16).toString("hex");
  await db.batch([
    sql`DELETE FROM supplier_imports WHERE created_at < now() - interval '1 day'`,
    sql`INSERT INTO supplier_imports (id, data, created_by)
        VALUES (${id}, ${JSON.stringify({ kind: "catalogue", changes: parsed.changes })}::jsonb, ${user.name})`,
  ]);
  return { ok: true, id, ...result };
}

export async function applyCatalogueImportAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = formText(data, "id", 64);
  const db = await getDb();
  const [row] = await db.query(sql`
    UPDATE supplier_imports SET applied_at = now()
    WHERE id = ${id} AND applied_at IS NULL AND created_at > now() - interval '1 day'
      AND data->>'kind' = 'catalogue'
    RETURNING data`);
  if (!row) return fail("This check has expired or was already saved. Check the file again.");
  const stored = (typeof row.data === "string" ? JSON.parse(row.data) : row.data) as {
    changes: ParsedCatalogueSheet["changes"];
  };
  await saveProductDrafts(
    db,
    stored.changes.map((c) => ({ slug: c.slug, item: c.item })),
    user.name,
  );
  refresh();
  const added = stored.changes.filter((c) => c.action === "add").length;
  const updated = stored.changes.length - added;
  return {
    ok: true,
    message: `Saved as drafts: ${added} added, ${updated} updated. Nothing is on the website until you click “Make it live on website”.`,
  };
}

/* ---------- Make it live ---------- */

export async function publishCatalogueAction(): Promise<FormState> {
  const user = await requireUser();
  const db = await getDb();
  const result = await publishCatalogue(db, user.name);
  refresh();
  return result;
}
