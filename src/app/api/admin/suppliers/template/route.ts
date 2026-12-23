import { apiUser } from "@/lib/admin/session";
import { supplierTemplateCsv } from "@/lib/admin/supplier-export";

/** An import template with the columns the supplier import understands. */
export async function GET() {
  if (!(await apiUser())) return new Response("Sign in again.", { status: 401 });
  return new Response(supplierTemplateCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="exinovia-supplier-import-template.csv"',
      "Cache-Control": "no-store",
    },
  });
}
