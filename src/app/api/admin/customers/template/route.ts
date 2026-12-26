import { apiUser } from "@/lib/admin/session";
import { customerTemplateCsv } from "@/lib/crm/customer-import";

/** An import template with the columns the customer import understands. */
export async function GET() {
  if (!(await apiUser())) return new Response("Sign in again.", { status: 401 });
  return new Response(customerTemplateCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="exinovia-customer-import-template.csv"',
      "Cache-Control": "no-store",
    },
  });
}
