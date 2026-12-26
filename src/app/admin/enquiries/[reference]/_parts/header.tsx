import Link from "next/link";
import { Check } from "lucide-react";
import { updateStageAction, setOwnerAction } from "@/app/admin/enquiries/actions";
import { CrmForm } from "@/components/crm/crm-form";
import { Chip, field, FollowUpText, PageHeader, StageChip } from "@/components/crm/ui";
import type { EnquiryDetail } from "@/lib/crm/enquiries";
import { dateTime } from "@/lib/crm/dates";
import { quantityText } from "@/lib/crm/rfq-email";
import { lostReasons, sourceLabel, stages } from "@/lib/crm/values";
import { cn } from "@/lib/utils";

/** "Acetone · 10 kg", "Niacinamide 25 kg · Hyaluronic acid 1 kg" or "A, B, C" for three or more. */
export function enquiryTitle(e: EnquiryDetail) {
  const p = e.productRows;
  if (p.length === 0) return e.customer.organisation || e.customer.name || e.reference;
  if (p.length === 1)
    return [p[0]!.name, quantityText(p[0]!.quantity, p[0]!.unit)].filter(Boolean).join(" · ");
  if (p.length === 2)
    return p
      .map((x) => [x.name, quantityText(x.quantity, x.unit)].filter(Boolean).join(" "))
      .join(" · ");
  return p.length > 4
    ? `${p
        .slice(0, 3)
        .map((x) => x.name)
        .join(", ")} + ${p.length - 3} more`
    : p.map((x) => x.name).join(", ");
}

export function EnquiryHeader({
  enquiry,
  team,
  earliestFollowUp,
}: {
  enquiry: EnquiryDetail;
  team: { id: string; name: string }[];
  earliestFollowUp?: string;
}) {
  const e = enquiry;
  const reached = stages.findIndex((s) => s.id === e.stage);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-[1_1_480px]">
          <PageHeader
            crumbs={[
              { href: "/admin/enquiries", label: "Enquiries" },
              { href: `/admin/enquiries/${e.reference}`, label: e.reference },
            ]}
            title={
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="break-words">{enquiryTitle(e)}</span>
                <span className="flex flex-wrap gap-1.5">
                  <StageChip stage={e.stage} />
                  {e.type === "reference" && (
                    <Chip tone="amber">
                      Reference{e.referrer?.business ? ` · via ${e.referrer.business}` : ""}
                    </Chip>
                  )}
                  {e.productRows.length > 1 && (
                    <Chip tone="grey">{e.productRows.length} products</Chip>
                  )}
                  {e.stage === "quoted" && e.buyerSteps.includes("po_received") && (
                    <Chip tone="green">PO received · confirm</Chip>
                  )}
                  {earliestFollowUp && (
                    <Chip tone="red">
                      <FollowUpText on={earliestFollowUp} prefix="Follow-up" />
                    </Chip>
                  )}
                </span>
              </span>
            }
          />
          <p className="mt-1.5 text-[13px] text-crm-muted">
            <span className="font-mono font-semibold text-primary">{e.reference}</span> ·{" "}
            <b className="font-semibold text-crm-teal">
              {e.type === "reference" ? "Reference enquiry" : "Fresh enquiry"}
            </b>{" "}
            · registered {dateTime(e.createdAt)} from{" "}
            {e.source === "website" ? "the website" : sourceLabel(e.source).toLowerCase()} · owner:{" "}
            {e.ownerName ?? "unassigned"}
            {e.customerId && (
              <>
                {" · "}
                <Link
                  href={`/admin/customers/${e.customerId}`}
                  className="font-semibold text-primary hover:underline"
                >
                  Customer record
                </Link>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <CrmForm action={setOwnerAction} submitLabel="Set" small inline tone="outline">
            <input type="hidden" name="reference" value={e.reference} />
            <label>
              <span className={field.label}>Owner</span>
              <select
                name="owner"
                defaultValue={e.ownerId ?? ""}
                className={cn(field.input, "h-9 w-44")}
              >
                <option value="">Unassigned</option>
                {team.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
          </CrmForm>
          <CrmForm
            action={updateStageAction}
            submitLabel="Update stage"
            small
            inline
            tone="outline"
          >
            <input type="hidden" name="reference" value={e.reference} />
            <label>
              <span className={field.label}>Stage</span>
              <select name="stage" defaultValue={e.stage} className={cn(field.input, "h-9 w-40")}>
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={field.label}>If lost, why</span>
              <select
                name="lostReason"
                defaultValue={e.lostReason.split(", ")[0] ?? ""}
                className={cn(field.input, "h-9 w-40")}
              >
                <option value="">Choose…</option>
                {lostReasons.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
          </CrmForm>
        </div>
      </div>

      <ol aria-label="Stages" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 crm:grid-cols-7">
        <li className="flex min-h-9 items-center gap-1.5 rounded-[9px] border border-crm-navy bg-crm-navy px-2.5 py-1.5 text-[12.5px] font-semibold text-white">
          <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
          Potential New
          <span className="sr-only">(done)</span>
        </li>
        {stages.map((s, i) => {
          const done = i < reached && !(e.stage === "lost" && s.id === "won");
          const current = s.id === e.stage;
          const skipped =
            (e.stage === "lost" && s.id === "won") || (e.stage === "won" && s.id === "lost");
          return (
            <li
              key={s.id}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex min-h-9 items-center gap-1.5 rounded-[9px] border px-2.5 py-1.5 text-[12.5px] font-semibold",
                done && "border-crm-navy bg-crm-navy text-white",
                current && "border-primary bg-canvas text-crm-navy ring-1 ring-primary",
                !done && !current && "border-crm-line bg-canvas text-crm-muted",
                skipped && "opacity-50",
              )}
            >
              {done ? (
                <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
              ) : (
                <span aria-hidden="true">{i + 2} ·</span>
              )}
              {s.label}
              {done && <span className="sr-only">(done)</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
