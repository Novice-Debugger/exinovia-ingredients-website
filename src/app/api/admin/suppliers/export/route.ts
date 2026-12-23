import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import { suppliersToCsv } from "@/lib/admin/supplier-export";
import { paramsFromUrl, supplierFilterFromParams } from "@/lib/admin/supplier-query";
import { listSuppliersWithIngredients } from "@/lib/admin/suppliers";

/** CSV export of the supplier database (same filters as the list), in the import's format. */
export async function GET(request: Request) {
  if (!(await apiUser())) return new Response("Sign in again.", { status: 401 });
  const { filter } = supplierFilterFromParams(paramsFromUrl(new URL(request.url)));
  const suppliers = await listSuppliersWithIngredients(await getDb(), filter);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(suppliersToCsv(suppliers), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="exinovia-suppliers-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
