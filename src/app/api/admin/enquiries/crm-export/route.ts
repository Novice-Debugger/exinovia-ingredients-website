import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import { listEnquiries, validId, type EnquirySummary } from "@/lib/crm/enquiries";
import { enquiryListParams } from "@/lib/crm/query";
import { quantityText } from "@/lib/crm/rfq-email";
import { sourceLabel, stageLabel } from "@/lib/crm/values";

/**
 * CSV of the enquiry list with the filters on screen, or only the ticked rows. Signed-in users only.
 */
export async function GET(request: Request) {
  const user = await apiUser();
  if (!user) return new Response("Sign in again.", { status: 401 });
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams);
  const { filter } = enquiryListParams(params, user.id);
  const ids = new Set(url.searchParams.getAll("ids").filter(validId));
  const { rows } = await listEnquiries(await getDb(), { ...filter, limit: 500 });
  const chosen = ids.size ? rows.filter((r) => ids.has(r.id)) : rows;
  const date = new Date().toISOString().slice(0, 10);
  return new Response("\uFEFF" + toCsv(chosen), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="exinovia-enquiries-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

const cell = (value: unknown) => {
  const s = String(value ?? "");
  // Spreadsheets run cells starting with = + - @ as formulas.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

function toCsv(rows: EnquirySummary[]) {
  const head = [
    "Enquiry no.",
    "Created",
    "Buyer",
    "POC",
    "Email",
    "Phone",
    "Products",
    "Source",
    "Referred by",
    "Stage",
    "Owner",
    "Buyer follow-up",
    "Supplier follow-up",
    "Last conversation note",
  ];
  const lines = rows.map((e) =>
    [
      e.reference,
      e.createdAt.toISOString().slice(0, 10),
      e.customer.organisation || e.customer.name,
      e.customer.name,
      e.customer.email,
      e.customer.phone,
      e.products
        .map((p) => [p.name, quantityText(p.quantity, p.unit)].filter(Boolean).join(" "))
        .join("; "),
      e.type === "reference" ? "Reference" : sourceLabel(e.source),
      e.referrer?.business ?? "",
      stageLabel(e.stage),
      e.ownerName ?? "",
      e.buyerFollowUpOn ?? "",
      e.supplierFollowUpOn ?? "",
      e.lastNote?.text ?? "",
    ]
      .map(cell)
      .join(","),
  );
  return [head.join(","), ...lines].join("\r\n");
}
