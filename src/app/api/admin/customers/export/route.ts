import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import { customersToCsv } from "@/lib/crm/customer-import";
import { isCustomerType, listCustomers } from "@/lib/crm/customers";

/** CSV export of the customers (same type and search as the list), in the import's format. */
export async function GET(request: Request) {
  if (!(await apiUser())) return new Response("Sign in again.", { status: 401 });
  const params = new URL(request.url).searchParams;
  const type = params.get("type");
  const q = (params.get("q") ?? "").trim().slice(0, 100);
  const { rows } = await listCustomers(await getDb(), {
    type: isCustomerType(type) ? type : undefined,
    query: q || undefined,
    limit: 100_000,
  });
  const date = new Date().toISOString().slice(0, 10);
  return new Response(customersToCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="exinovia-customers-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
