import { getDb } from "@/lib/admin/db";
import { apiUser } from "@/lib/admin/session";
import { getReport, reportPeriod, reportTables } from "@/lib/crm/reports";

/** CSV of one report table (or all of them) for the chosen period. Signed-in users only. */
export async function GET(request: Request) {
  const user = await apiUser();
  if (!user) return new Response("Sign in again.", { status: 401 });
  const url = new URL(request.url);
  const { period } = reportPeriod(Object.fromEntries(url.searchParams));
  const tables = reportTables(await getReport(await getDb(), period));
  const name = url.searchParams.get("table") ?? "all";
  const chosen =
    name === "all" ? Object.values(tables) : name in tables ? [tables[name]!] : undefined;
  if (!chosen) return new Response("Unknown report.", { status: 404 });
  const body = chosen
    .map((t) =>
      [[t.title], [`${period.from} to ${period.to}`], ...t.rows].map(csvLine).join("\r\n"),
    )
    .join("\r\n\r\n");
  return new Response("\uFEFF" + body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="exinovia-report-${name}-${period.from}-to-${period.to}.csv"`,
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

const csvLine = (row: (string | number)[]) => row.map(cell).join(",");
