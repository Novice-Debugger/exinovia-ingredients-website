import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import { loadDraft } from "@/lib/crm/catalogue-draft";
import { catalogueToXlsx } from "@/lib/crm/catalogue-sheet";

/** The website catalogue (drafts included) as an Excel workbook in the upload format. */
export async function GET() {
  if (!(await apiUser())) return new Response("Sign in again.", { status: 401 });
  const { model } = await loadDraft(await getDb());
  const date = new Date().toISOString().slice(0, 10);
  return new Response(new Blob([catalogueToXlsx(model) as Uint8Array<ArrayBuffer>]), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="exinovia-catalogue-${date}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
