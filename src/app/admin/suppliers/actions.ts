"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/admin/action-form";
import type { MatchState } from "@/components/crm/match-dialog";
import { getDb } from "@/lib/admin/db";
import { requireOwner, requireUser } from "@/lib/admin/session";
import {
  applyImport,
  claimPendingImport,
  ImportFileError,
  parseSupplierRows,
  planImport,
  readSpreadsheet,
  releasePendingImport,
  savePendingImport,
} from "@/lib/admin/supplier-import";
import { getIngredientMatcher } from "@/lib/admin/supplier-query";
import { addIngredientsToSupplier, ingredientsFromForm } from "@/lib/crm/claude-capture";
import { fillSupplierFrom, matchStep, supplierProbe } from "@/lib/crm/contacts";
import {
  addSupplierIngredient,
  createSupplier,
  deleteSupplier,
  DuplicateIngredientError,
  getSupplier,
  parseSupplierForm,
  parseTermsForm,
  removeSupplierIngredient,
  similarSupplierIngredients,
  type SimilarIngredient,
  updateSupplier,
  updateSupplierIngredient,
} from "@/lib/admin/suppliers";

/*
 * Supplier database actions. Every action checks who is signed in itself. Team members and owners
 * can add and edit; only owners can delete a supplier.
 */

/** "Add an ingredient": may come back with entries already listed, to update one instead. */
export type IngredientAddState = FormState & { similar?: SimilarIngredient[] };

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();
const fail = (message: string): FormState => ({ ok: false, message });
const validId = (id: string) => /^\d{1,18}$/.test(id);

export async function createSupplierAction(_: MatchState, data: FormData): Promise<MatchState> {
  const user = await requireUser();
  const parsed = parseSupplierForm(data);
  if (parsed.error !== undefined) return fail(parsed.error);
  const db = await getDb();
  const step = await matchStep(db, "supplier", data, supplierProbe(parsed.input));
  if ("ask" in step) return { ok: false, matches: step.ask };
  if (step.into) {
    await fillSupplierFrom(db, step.into, parsed.input, user.name);
    redirect(`/admin/suppliers/${step.into}?merged=1`);
  }
  const id = await createSupplier(db, parsed.input, user.name);
  redirect(`/admin/suppliers/${id}?added=1`);
}

/** Add supplier or manufacturer: the details plus every ingredient typed, pasted or uploaded. */
export async function createSupplierWithIngredientsAction(
  _: MatchState,
  data: FormData,
): Promise<MatchState> {
  const user = await requireUser();
  const kind = text(data, "kind");
  data.set("type", kind === "distributor" ? "distributor" : "manufacturer");
  if (kind === "both")
    data.set(
      "notes",
      [text(data, "notes"), "Manufacturer and distributor"].filter(Boolean).join("\n"),
    );
  const parsed = parseSupplierForm(data);
  if (parsed.error !== undefined) return fail(parsed.error);
  const db = await getDb();
  const step = await matchStep(db, "supplier", data, supplierProbe(parsed.input));
  if ("ask" in step) return { ok: false, matches: step.ask };
  let id: string;
  if (step.into) {
    id = step.into;
    await fillSupplierFrom(db, id, parsed.input, user.name);
  } else id = await createSupplier(db, parsed.input, user.name);
  const added = await addIngredientsToSupplier(
    db,
    id,
    ingredientsFromForm(data),
    step.into ? "added to the supplier" : "added with the supplier",
    user.name,
  );
  redirect(
    `/admin/suppliers/${id}?${step.into ? "merged" : "added"}=1${added ? `&products=${added}` : ""}`,
  );
}

export async function updateSupplierAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = text(data, "id");
  const parsed = parseSupplierForm(data);
  if (parsed.error !== undefined) return fail(parsed.error);
  if (!validId(id) || !(await updateSupplier(await getDb(), id, parsed.input, user.name)))
    return fail("This supplier no longer exists.");
  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteSupplierAction(_: FormState, data: FormData): Promise<FormState> {
  await requireOwner();
  const id = text(data, "id");
  if (data.get("confirm") !== "yes") return fail("Tick the box to confirm.");
  if (validId(id)) await deleteSupplier(await getDb(), id);
  redirect("/admin/suppliers?deleted=1");
}

export async function addIngredientAction(
  _: IngredientAddState,
  data: FormData,
): Promise<IngredientAddState> {
  const user = await requireUser();
  const supplierId = text(data, "supplierId");
  const ingredient = getIngredientMatcher().resolve(text(data, "ingredient").slice(0, 200));
  if (!ingredient) return fail("Enter the ingredient name.");
  const parsed = parseTermsForm(data);
  if (parsed.error !== undefined) return fail(parsed.error);
  const db = await getDb();
  if (!validId(supplierId) || !(await getSupplier(db, supplierId)))
    return fail("This supplier no longer exists.");
  // The same or a nearly identical ingredient already listed: ask whether to update that entry.
  const decision = text(data, "ingredientDecision");
  const update = /^update:(\d{1,18})$/.exec(decision)?.[1];
  if (update) {
    const similar = await similarSupplierIngredients(
      db,
      supplierId,
      ingredient,
      parsed.terms.grade,
    );
    const target = similar.find((s) => s.id === update);
    if (!target)
      return fail("That entry is no longer listed. Check the ingredients and try again.");
    try {
      await updateSupplierIngredient(
        db,
        supplierId,
        update,
        { ...parsed.terms, grade: parsed.terms.grade || target.grade },
        user.name,
      );
    } catch (error) {
      if (error instanceof DuplicateIngredientError) return fail(error.message);
      throw error;
    }
    refresh();
    return {
      ok: true,
      message: `Updated ${target.name}${target.grade ? ` · ${target.grade}` : ""}.`,
    };
  }
  if (decision !== "new") {
    const similar = await similarSupplierIngredients(
      db,
      supplierId,
      ingredient,
      parsed.terms.grade,
    );
    if (similar.length) return { ok: false, similar } as IngredientAddState;
  }
  await addSupplierIngredient(db, supplierId, ingredient, parsed.terms, user.name);
  refresh();
  return {
    ok: true,
    message: ingredient.slug
      ? `Added ${ingredient.name} (linked to the catalogue).`
      : `Added ${ingredient.name}. It is not in the website catalogue, so it is kept as typed.`,
  };
}

export async function updateIngredientAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const supplierId = text(data, "supplierId");
  const ingredientId = text(data, "ingredientId");
  const parsed = parseTermsForm(data);
  if (parsed.error !== undefined) return fail(parsed.error);
  if (!validId(supplierId) || !validId(ingredientId)) return fail("This offer no longer exists.");
  try {
    const found = await updateSupplierIngredient(
      await getDb(),
      supplierId,
      ingredientId,
      parsed.terms,
      user.name,
    );
    if (!found) return fail("This offer no longer exists.");
  } catch (error) {
    if (error instanceof DuplicateIngredientError) return fail(error.message);
    throw error;
  }
  refresh();
  return { ok: true, message: "Saved." };
}

export async function removeIngredientAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const supplierId = text(data, "supplierId");
  const ingredientId = text(data, "ingredientId");
  if (validId(supplierId) && validId(ingredientId))
    await removeSupplierIngredient(await getDb(), supplierId, ingredientId, user.name);
  refresh();
  return { ok: true, message: "Removed." };
}

/* ---------- Spreadsheet import ---------- */

export interface ImportCheck {
  ok?: boolean;
  message?: string;
  id?: string;
  fileName?: string;
  sheet?: string;
  columns?: { header: string; field: string }[];
  ignoredColumns?: string[];
  dataRows?: number;
  newSuppliers?: number;
  updatedSuppliers?: number;
  ingredientOffers?: number;
  problems?: string[];
  sample?: { name: string; ingredients: number; existing: boolean }[];
}

const MAX_FILE_BYTES = 3.5 * 1024 * 1024;

export async function checkImportAction(_: ImportCheck, data: FormData): Promise<ImportCheck> {
  const user = await requireUser();
  const file = data.get("file");
  if (!(file instanceof File) || file.size === 0)
    return { ok: false, message: "Choose a spreadsheet to check." };
  if (file.size > MAX_FILE_BYTES)
    return { ok: false, message: "The file is larger than 3.5 MB. Split it into smaller files." };
  let parsed;
  try {
    const sheets = readSpreadsheet(file.name, new Uint8Array(await file.arrayBuffer()));
    parsed = parseSupplierRows(sheets, getIngredientMatcher());
  } catch (error) {
    if (error instanceof ImportFileError) return { ok: false, message: error.message };
    throw error;
  }
  if (parsed.suppliers.length === 0)
    return {
      ok: false,
      message: "No suppliers were found in this file.",
      problems: parsed.problems,
      columns: parsed.columns,
    };
  const db = await getDb();
  const plan = await planImport(db, parsed);
  const id = randomBytes(16).toString("hex");
  await savePendingImport(db, id, parsed, user.name);
  return {
    ok: true,
    id,
    fileName: file.name,
    sheet: parsed.sheet,
    columns: parsed.columns,
    ignoredColumns: parsed.ignoredColumns,
    dataRows: parsed.dataRows,
    newSuppliers: plan.newSuppliers,
    updatedSuppliers: plan.updatedSuppliers,
    ingredientOffers: plan.ingredientOffers,
    problems: parsed.problems.slice(0, 200),
    sample: parsed.suppliers.slice(0, 12).map((s, i) => ({
      name: s.fields.name ?? "",
      ingredients: s.ingredients.length,
      existing: Boolean(plan.matches[i]),
    })),
  };
}

export async function applyImportAction(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = text(data, "id");
  if (!/^[0-9a-f]{32}$/.test(id)) return fail("Check the file again.");
  const db = await getDb();
  const parsed = await claimPendingImport(db, id);
  if (!parsed)
    return fail(
      "This check has already been imported or is more than a day old. Check the file again.",
    );
  try {
    const plan = await applyImport(db, parsed, user.name);
    refresh();
    return {
      ok: true,
      message: `Imported. ${plan.newSuppliers} new supplier${plan.newSuppliers === 1 ? "" : "s"}, ${plan.updatedSuppliers} updated, ${plan.ingredientOffers} ingredient offer${plan.ingredientOffers === 1 ? "" : "s"} added or updated.`,
    };
  } catch (error) {
    await releasePendingImport(db, id);
    console.error("[suppliers] import failed", error);
    return fail(
      "The import failed and nothing was saved. Try again, or check the file for unusual values.",
    );
  }
}

/**
 * Ingredients → Add a supplier: a short form for a supplier of the open ingredient. If it is
 * probably a supplier already here, the pop-up asks first; adding to it fills in blanks only.
 */
export async function addSupplierForIngredientAction(
  _: MatchState,
  data: FormData,
): Promise<MatchState> {
  const user = await requireUser();
  const ingredient = getIngredientMatcher().resolve(text(data, "ingredient").slice(0, 200));
  if (!ingredient) return fail("This ingredient is no longer listed. Reload the page.");
  const parsed = parseSupplierForm(data);
  if (parsed.error !== undefined) return fail(parsed.error);
  const terms = parseTermsForm(data);
  if (terms.error !== undefined) return fail(terms.error);
  const input = { ...parsed.input, notes: "" };
  const db = await getDb();
  const step = await matchStep(db, "supplier", data, supplierProbe(input));
  if ("ask" in step) return { ok: false, matches: step.ask };
  let id: string;
  if (step.into) {
    id = step.into;
    await fillSupplierFrom(db, id, input, user.name);
  } else id = await createSupplier(db, input, user.name);
  await addSupplierIngredient(db, id, ingredient, terms.terms, user.name);
  refresh();
  const [row] = await db.query({ text: "SELECT name FROM suppliers WHERE id = $1", params: [id] });
  return {
    ok: true,
    message: step.into
      ? `${ingredient.name} added to ${String(row?.name ?? "the supplier")}.`
      : `${String(row?.name ?? "Supplier")} added with ${ingredient.name}.`,
  };
}
