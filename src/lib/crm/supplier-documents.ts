import { sql, type Db } from "@/lib/admin/db";
import { normaliseName } from "@/lib/admin/ingredient-match";
import { getIngredientMatcher } from "@/lib/admin/supplier-query";
import { getCatalog } from "@/lib/catalog";
import type { DocumentIngredient, DocumentReading } from "./claude";

/**
 * Ingredients found in a supplier's document, checked against the Ingredients list: already listed,
 * new (will be created), a possible duplicate (same CAS as a listed ingredient under another name),
 * or to check (Claude was unsure).
 */

export type FoundStatus = "listed" | "new" | "duplicate";

export interface FoundIngredient extends DocumentIngredient {
  status: FoundStatus;
  /** The listed ingredient it matches (listed), or may be the same as (duplicate). */
  listedName?: string;
}

export interface CheckedDocument extends Omit<DocumentReading, "ingredients"> {
  ingredients: FoundIngredient[];
}

/** Names on the Ingredients list: the catalogue and ingredients suppliers offer. */
export async function ingredientNames(db: Db): Promise<string[]> {
  const rows = await db.query(sql`
    SELECT DISTINCT ingredient_name FROM supplier_ingredients WHERE product_slug IS NULL
    ORDER BY ingredient_name LIMIT 3000`);
  const names = new Set(getCatalog().products.map((p) => p.name));
  for (const r of rows) names.add(String(r.ingredient_name));
  return [...names].sort((a, b) => a.localeCompare(b));
}

export async function checkIngredients(
  db: Db,
  items: DocumentIngredient[],
): Promise<FoundIngredient[]> {
  const matcher = getIngredientMatcher();
  const catalog = getCatalog();
  const byCas = new Map<string, string>();
  for (const p of catalog.products) if (p.cas) byCas.set(p.cas.trim(), p.name);
  const resolved = items.map((i) => matcher.resolve(i.name));
  const freeKeys = resolved.filter((r) => r && !r.slug).map((r) => r!.key);
  const known = new Set(
    freeKeys.length
      ? (
          await db.query(sql`
            SELECT DISTINCT ingredient_key FROM supplier_ingredients
            WHERE ingredient_key = ANY (${freeKeys}::text[])`)
        ).map((r) => String(r.ingredient_key))
      : [],
  );
  const seen = new Set<string>();
  return items.map((item, i) => {
    const r = resolved[i];
    const key = r?.key ?? `x:${normaliseName(item.name)}`;
    const repeat = seen.has(key);
    seen.add(key);
    if (r?.slug) return { ...item, status: "listed", listedName: r.name };
    if (r && known.has(r.key)) return { ...item, status: "listed", listedName: r.name };
    const sameCas = item.cas ? byCas.get(item.cas.trim()) : undefined;
    if (sameCas) return { ...item, status: "duplicate", listedName: sameCas };
    return { ...item, status: repeat ? "duplicate" : "new", listedName: undefined };
  });
}

export async function checkDocument(db: Db, reading: DocumentReading): Promise<CheckedDocument> {
  return { ...reading, ingredients: await checkIngredients(db, reading.ingredients) };
}

/** Ingredients already read from an email (Claude, or an attached spreadsheet), for review. */
export async function emailDocuments(
  db: Db,
  email: {
    subject: string;
    attachments: { name: string }[];
    reading: import("./emails").EmailReading;
  },
): Promise<CheckedDocument[]> {
  const claude = email.reading.claude;
  const items: DocumentIngredient[] =
    claude && claude.ingredients.length
      ? claude.ingredients.map((i) => ({
          ...i,
          page: 1,
          line: [i.name, i.cas, i.pack].filter(Boolean).join(" · "),
          check: "",
        }))
      : (email.reading.priceList ?? []).map((r) => ({
          name: r.name,
          cas: r.cas,
          grade: "",
          pack: "",
          page: 1,
          line: [r.name, r.cas, r.price !== undefined ? `₹ ${r.price}/${r.unit}` : ""]
            .filter(Boolean)
            .join(" · "),
          check: "",
        }));
  if (items.length === 0) return [];
  const by = claude && claude.ingredients.length ? "claude" : "rules";
  return [
    {
      by,
      fileName:
        email.attachments.length === 1 ? email.attachments[0]!.name : "Attachments in this email",
      title: email.subject.slice(0, 120) || "This email",
      subtitle:
        by === "claude"
          ? "Read by Claude from the email and its attachments"
          : "Read from the attached spreadsheet",
      pageCount: 1,
      ingredients: await checkIngredients(db, items),
    },
  ];
}
