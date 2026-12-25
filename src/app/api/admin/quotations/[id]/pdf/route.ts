import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import { quotationPdf } from "@/lib/crm/quotation-send";

/** The customer's copy of a quotation as a PDF (no supplier names or costs). */
export async function GET(request: Request, ctx: RouteContext<"/api/admin/quotations/[id]/pdf">) {
  if (!(await apiUser())) return new Response("Sign in again.", { status: 401 });
  const { id } = await ctx.params;
  const result = await quotationPdf(await getDb(), id);
  if (!result) return new Response("Quotation not found.", { status: 404 });
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new Response(Buffer.from(result.bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${result.fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
