import { sql, type Db } from "@/lib/admin/db";

/**
 * The ingredient list in the CRM: every catalogue ingredient (listed on the website) and every
 * ingredient suppliers offer that is not in the catalogue yet, with how many suppliers offer it,
 * the lowest listed price and how often it has been asked for.
 */

export interface CatalogueIngredient {
  slug: string;
  name: string;
  cas?: string;
  inci?: string;
  aka?: readonly string[];
  categoryId: string;
  categoryLabel: string;
}

export interface IngredientRow {
  key: string;
  slug?: string;
  name: string;
  cas: string;
  categoryId?: string;
  categoryLabel: string;
  onWebsite: boolean;
  suppliers: number;
  lowestPrice?: { price: number; currency: string; unit: string };
  enquiries: number;
  updatedAt?: Date;
}

export interface IngredientFilter {
  query?: string;
  category?: string;
  /** "website": catalogue only; "unlisted": offered by suppliers but not on the website. */
  listing?: "website" | "unlisted";
  /** Only ingredients at least one supplier offers. */
  withSuppliers?: boolean;
}

export async function listIngredients(
  db: Db,
  catalogue: readonly CatalogueIngredient[],
  filter: IngredientFilter = {},
): Promise<IngredientRow[]> {
  const [offers, asked] = await Promise.all([
    db.query(sql`
      SELECT i.ingredient_key, min(i.ingredient_name) AS name, count(DISTINCT i.supplier_id)::int AS suppliers,
        max(i.updated_at) AS updated_at,
        (SELECT row_to_json(x) FROM (
          SELECT j.price, j.currency, j.price_unit AS unit FROM supplier_ingredients j
          JOIN suppliers s ON s.id = j.supplier_id AND s.status = 'active'
          WHERE j.ingredient_key = i.ingredient_key AND j.price IS NOT NULL
          ORDER BY (j.currency = 'INR') DESC, j.price LIMIT 1) x) AS lowest
      FROM supplier_ingredients i JOIN suppliers s ON s.id = i.supplier_id AND s.status = 'active'
      GROUP BY i.ingredient_key`),
    db.query(
      sql`SELECT ingredient_key, count(DISTINCT enquiry_id)::int AS n FROM enquiry_products GROUP BY ingredient_key`,
    ),
  ]);
  const offerOf = new Map(offers.map((o) => [String(o.ingredient_key), o]));
  const askedOf = new Map(asked.map((a) => [String(a.ingredient_key), Number(a.n)]));
  const lowest = (value: unknown) => {
    const v = (typeof value === "string" ? JSON.parse(value) : value) as {
      price: number | string;
      currency: string;
      unit: string;
    } | null;
    return v ? { price: Number(v.price), currency: v.currency, unit: v.unit } : undefined;
  };

  const rows: IngredientRow[] = catalogue.map((p) => {
    const offer = offerOf.get(p.slug);
    return {
      key: p.slug,
      slug: p.slug,
      name: p.name,
      cas: p.cas ?? "",
      categoryId: p.categoryId,
      categoryLabel: p.categoryLabel,
      onWebsite: true,
      suppliers: Number(offer?.suppliers ?? 0),
      lowestPrice: lowest(offer?.lowest),
      enquiries: askedOf.get(p.slug) ?? 0,
      updatedAt: offer?.updated_at ? new Date(offer.updated_at as string) : undefined,
    };
  });
  for (const offer of offers) {
    const key = String(offer.ingredient_key);
    if (!key.startsWith("x:")) continue;
    rows.push({
      key,
      name: String(offer.name),
      cas: "",
      categoryLabel: "Not in the catalogue",
      onWebsite: false,
      suppliers: Number(offer.suppliers ?? 0),
      lowestPrice: lowest(offer.lowest),
      enquiries: askedOf.get(key) ?? 0,
      updatedAt: offer.updated_at ? new Date(offer.updated_at as string) : undefined,
    });
  }

  const q = filter.query?.trim().toLowerCase();
  const akaOf = new Map(
    catalogue.map((p) => [p.slug, [p.inci ?? "", ...(p.aka ?? [])].join(" ").toLowerCase()]),
  );
  return rows
    .filter((r) => !filter.category || r.categoryId === filter.category)
    .filter((r) => filter.listing !== "website" || r.onWebsite)
    .filter((r) => filter.listing !== "unlisted" || !r.onWebsite)
    .filter((r) => !filter.withSuppliers || r.suppliers > 0)
    .filter(
      (r) =>
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.cas.toLowerCase().includes(q) ||
        (r.slug !== undefined && akaOf.get(r.slug)!.includes(q)),
    )
    .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true }));
}

export interface IngredientOffer {
  supplierId: string;
  supplierName: string;
  city: string;
  status: string;
  grade: string;
  price?: number;
  currency: string;
  unit: string;
  moqKg?: number;
  leadDays?: number;
  updatedAt: Date;
}

/** Every supplier's terms for one ingredient, cheapest first. */
export async function ingredientOffers(db: Db, key: string): Promise<IngredientOffer[]> {
  const rows = await db.query(sql`
    SELECT i.*, s.name AS supplier_name, s.city, s.status FROM supplier_ingredients i
    JOIN suppliers s ON s.id = i.supplier_id
    WHERE i.ingredient_key = ${key}
    ORDER BY (s.status = 'active') DESC, i.price NULLS LAST, lower(s.name)`);
  return rows.map((r) => ({
    supplierId: String(r.supplier_id),
    supplierName: String(r.supplier_name),
    city: String(r.city ?? ""),
    status: String(r.status),
    grade: String(r.grade ?? ""),
    price: r.price === null ? undefined : Number(r.price),
    currency: String(r.currency || "INR"),
    unit: String(r.price_unit || "kg"),
    moqKg: r.moq_kg === null ? undefined : Number(r.moq_kg),
    leadDays: r.lead_time_days === null ? undefined : Number(r.lead_time_days),
    updatedAt: new Date(r.updated_at as string),
  }));
}
