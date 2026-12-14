import { Download } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { controlStyles } from "@/components/ui/form-controls";
import { enquiryStatuses } from "@/config/enquiries";
import {
  formatReceived,
  kindLabel,
  kindOptions,
  statusLabel,
  summariseRequirement,
} from "@/lib/enquiry/present";
import { getEnquiryStore } from "@/lib/enquiry/store";
import { cn } from "@/lib/utils";

type SearchParams = PageProps<"/admin/enquiries">["searchParams"];
const one = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) || undefined;

export default function EnquiriesPage({ searchParams }: PageProps<"/admin/enquiries">) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Enquiry inbox</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Every registered website enquiry, newest first.
          </p>
        </div>
      </div>
      <Suspense fallback={<Skeleton className="mt-6 h-96 w-full rounded-card" />}>
        <EnquiryList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function EnquiryList({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const params = await searchParams;
  const filter = { status: one(params.status), kind: one(params.kind), query: one(params.q) };
  const records = await getEnquiryStore().list({ ...filter, limit: 300 });
  const exportQuery = new URLSearchParams(
    Object.entries(filter).filter((e): e is [string, string] => !!e[1]),
  ).toString();

  return (
    <>
      <form className="mt-6 flex flex-wrap items-end gap-3" action="/admin/enquiries">
        <input
          name="q"
          defaultValue={filter.query}
          placeholder="Reference, name, email or phone"
          aria-label="Search enquiries"
          className={controlStyles(false, "h-10 w-72")}
        />
        <select
          name="status"
          defaultValue={filter.status ?? ""}
          aria-label="Status"
          className={controlStyles(false, "h-10")}
        >
          <option value="">All statuses</option>
          {enquiryStatuses.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          name="kind"
          defaultValue={filter.kind ?? ""}
          aria-label="Type"
          className={controlStyles(false, "h-10")}
        >
          <option value="">All types</option>
          {kindOptions.map((k) => (
            <option key={k.id} value={k.id}>
              {k.label}
            </option>
          ))}
        </select>
        <button className="h-10 rounded-control bg-primary px-4 text-sm font-semibold text-white">
          Filter
        </button>
        <a
          href={`/api/admin/enquiries/export${exportQuery ? `?${exportQuery}` : ""}`}
          className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <Download className="size-4" aria-hidden="true" /> Export CSV
        </a>
      </form>

      {records.length === 0 ? (
        <p className="mt-6 rounded-card border border-line bg-canvas p-8 text-center text-ink-muted">
          No enquiries found.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-card border border-line bg-canvas">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-xs font-semibold tracking-wide text-ink-muted uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Reference
                </th>
                <th scope="col" className="px-4 py-3">
                  Received
                </th>
                <th scope="col" className="px-4 py-3">
                  Type
                </th>
                <th scope="col" className="px-4 py-3">
                  Customer
                </th>
                <th scope="col" className="px-4 py-3">
                  Requirement
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {records.map((r) => (
                <tr key={r.reference} className="align-top hover:bg-surface/60">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/enquiries/${r.reference}`}
                      className="font-mono font-semibold text-primary hover:underline"
                    >
                      {r.reference}
                    </Link>
                    {r.teamNotification === "failed" && (
                      <span className="mt-1 block w-fit rounded bg-danger-soft px-1.5 text-[11px] font-semibold text-danger">
                        Email failed
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-ink-muted">
                    {formatReceived(r.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{kindLabel(r.kind)}</td>
                  <td className="px-4 py-3">
                    <span className="block font-medium text-ink">{r.contact.name}</span>
                    <span className="block text-xs text-ink-subtle">
                      {[r.contact.organisation, r.contact.email ?? r.contact.phone]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </td>
                  <td className="max-w-sm px-4 py-3 text-ink-muted">
                    <span className="line-clamp-2">{summariseRequirement(r)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
                        r.status === "received"
                          ? "bg-accent-soft text-accent-strong"
                          : "bg-surface-strong text-ink-muted",
                      )}
                    >
                      {statusLabel(r.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
