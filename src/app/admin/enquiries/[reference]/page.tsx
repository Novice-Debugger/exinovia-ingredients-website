import { contactFields, getEnquiryKind } from "@/config/enquiries";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { StatusForm } from "@/components/admin/status-form";
import { Skeleton } from "@/components/ui/skeleton";
import { fieldRows } from "@/lib/enquiry/email";
import { formatReceived, kindLabel, statusLabel } from "@/lib/enquiry/present";
import { requireUser } from "@/lib/admin/session";
import { getEnquiryStore } from "@/lib/enquiry/store";
import { formatQuantity } from "@/lib/enquiry/units";

type Params = PageProps<"/admin/enquiries/[reference]">["params"];

export default function EnquiryDetailPage({ params }: PageProps<"/admin/enquiries/[reference]">) {
  return (
    <>
      <Link
        href="/admin/enquiries"
        className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> All enquiries
      </Link>
      <Suspense fallback={<Skeleton className="mt-6 h-96 w-full rounded-card" />}>
        <EnquiryDetail params={params} />
      </Suspense>
    </>
  );
}

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 py-2 sm:grid-cols-[11rem_1fr]">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="whitespace-pre-wrap text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const card = "border-line bg-canvas rounded-card border p-5";

async function EnquiryDetail({ params }: { params: Params }) {
  await connection();
  await requireUser();
  const { reference } = await params;
  const record = await getEnquiryStore().get(reference);
  if (!record) notFound();
  const kind = getEnquiryKind(record.kind);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        <div>
          <h1 className="font-mono text-2xl font-bold text-ink">{record.reference}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {kindLabel(record.kind)} ({record.family}) · received {formatReceived(record.createdAt)}{" "}
            · {statusLabel(record.status)}
          </p>
        </div>

        <section className={card}>
          <h2 className="mb-2 font-semibold text-ink">Contact</h2>
          <Rows rows={fieldRows(contactFields, record.contact)} />
        </section>

        {record.product && (
          <section className={card}>
            <h2 className="mb-2 font-semibold text-ink">Ingredient</h2>
            <Rows
              rows={[
                ["Ingredient", record.product.name],
                ...(record.product.categoryName
                  ? [["Category", record.product.categoryName] as [string, string]]
                  : []),
                ...(record.product.grade
                  ? [
                      [record.product.gradeLabel ?? "Grade", record.product.grade] as [
                        string,
                        string,
                      ],
                    ]
                  : []),
              ]}
            />
          </section>
        )}

        {record.lines.length > 0 && (
          <section className={card}>
            <h2 className="mb-3 font-semibold text-ink">Requirements ({record.lines.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-ink-muted uppercase">
                  <tr>
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Ingredient</th>
                    <th className="py-2 pr-3">Grade / specification</th>
                    <th className="py-2 pr-3">Quantity</th>
                    <th className="py-2">Packaging</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {record.lines.map((line, i) => (
                    <tr key={i} className="align-top">
                      <td className="py-2 pr-3 text-ink-subtle">{i + 1}</td>
                      <td className="py-2 pr-3">
                        {line.productUrl ? (
                          <a href={line.productUrl} className="text-primary hover:underline">
                            {line.name}
                          </a>
                        ) : (
                          <span>{line.name}</span>
                        )}
                        {!line.listed && (
                          <span className="ml-1 text-xs text-accent-strong">
                            (not in catalogue)
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-ink-muted">
                        {[line.grade, line.specification].filter(Boolean).join(" · ") || "-"}
                      </td>
                      <td className="py-2 pr-3 text-ink-muted">
                        {line.quantity !== undefined && line.unit
                          ? formatQuantity(line.quantity, line.unit)
                          : "To be confirmed"}
                      </td>
                      <td className="py-2 text-ink-muted">{line.packaging ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {record.pasted && (
          <section className={card}>
            <h2 className="mb-2 font-semibold text-ink">Pasted requirement list</h2>
            <pre className="rounded-lg bg-surface p-3 font-mono text-sm whitespace-pre-wrap text-ink">
              {record.pasted}
            </pre>
          </section>
        )}

        {kind && (
          <section className={card}>
            <h2 className="mb-2 font-semibold text-ink">Details</h2>
            <Rows rows={fieldRows(kind.fields, record.fields)} />
          </section>
        )}
      </div>

      <aside className="space-y-6">
        <section className={card}>
          <h2 className="mb-3 font-semibold text-ink">Update</h2>
          <StatusForm reference={record.reference} status={record.status} />
        </section>
        <section className={card}>
          <h2 className="mb-2 font-semibold text-ink">Delivery</h2>
          <Rows
            rows={[
              ["Team email", record.teamNotification],
              ["Customer acknowledgement", record.customerAcknowledgement],
            ]}
          />
        </section>
        <section className={card}>
          <h2 className="mb-3 font-semibold text-ink">History</h2>
          {record.events.length === 0 ? (
            <p className="text-sm text-ink-subtle">No activity yet.</p>
          ) : (
            <ol className="space-y-3 text-sm">
              {record.events.map((event, i) => (
                <li key={i} className="border-l-2 border-line pl-3">
                  <p className="text-ink">
                    {event.type === "status_change"
                      ? `${statusLabel(event.fromStatus ?? "")} → ${statusLabel(event.toStatus ?? "")}`
                      : event.type === "note"
                        ? "Note"
                        : "Delivery"}
                  </p>
                  {event.note && <p className="whitespace-pre-wrap text-ink-muted">{event.note}</p>}
                  <p className="text-xs text-ink-subtle">
                    {formatReceived(event.createdAt)}
                    {event.actor ? ` · ${event.actor}` : ""}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </aside>
    </div>
  );
}
