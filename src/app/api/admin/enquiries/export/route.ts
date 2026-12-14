import { getEnquiryStore } from "@/lib/enquiry/store";
import { enquiriesToCsv } from "@/lib/enquiry/present";

/** CSV export of enquiries (same filters as the inbox). Protected by src/proxy.ts. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const records = await getEnquiryStore().list({
    status: url.searchParams.get("status") || undefined,
    kind: url.searchParams.get("kind") || undefined,
    query: url.searchParams.get("q") || undefined,
    delivery: url.searchParams.get("delivery") === "failed" ? "failed" : undefined,
    limit: 1000,
  });
  const date = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + enquiriesToCsv(records), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="exinovia-enquiries-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
