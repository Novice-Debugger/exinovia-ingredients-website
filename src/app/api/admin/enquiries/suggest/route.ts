import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import { filterColumns, suggestColumn, type FilterColumn } from "@/lib/crm/enquiries";
import { enquiryListParams } from "@/lib/crm/query";

/**
 * Top five values for a column header search, from the list as filtered on screen.
 * GET ?col=buyer&text=ur plus the list's own parameters. Signed-in users only.
 */
export async function GET(request: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "Sign in again." }, { status: 401 });
  const url = new URL(request.url);
  const column = url.searchParams.get("col") as FilterColumn;
  if (!filterColumns.includes(column))
    return Response.json({ error: "Unknown column." }, { status: 400 });
  const text = (url.searchParams.get("text") ?? "").trim();
  if (!text) return Response.json({ values: [] });
  const { filter } = enquiryListParams(Object.fromEntries(url.searchParams), user.id);
  const values = await suggestColumn(await getDb(), column, text, filter);
  return Response.json({ values }, { headers: { "Cache-Control": "no-store" } });
}
