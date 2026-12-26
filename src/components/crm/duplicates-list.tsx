import Link from "next/link";
import { mergeAction } from "@/app/admin/contacts/actions";
import { getDb } from "@/lib/admin/db";
import { possibleDuplicates, type CompanyMatch, type OwnerKind } from "@/lib/crm/contacts";
import { cn } from "@/lib/utils";
import { ActionButton } from "./crm-form";
import { btn, Card, Chip, EmptyState } from "./ui";

/**
 * Possible duplicates: pairs of suppliers (or customers) that are probably the same company.
 * Nothing is merged automatically; each merge is one click on the record to keep.
 */
export async function DuplicatesList({ kind }: { kind: OwnerKind }) {
  const pairs = await possibleDuplicates(await getDb(), kind);
  const noun = kind === "supplier" ? "supplier" : "customer";
  if (pairs.length === 0)
    return (
      <Card className="mt-5">
        <EmptyState title="No possible duplicates">
          No two {noun}s share an email, GSTIN, website, company email domain, phone or name.
        </EmptyState>
      </Card>
    );
  return (
    <ul className="mt-5 flex flex-col gap-3">
      {pairs.map(({ a, b, reasons, strong }) => (
        <li key={`${a.id}-${b.id}`}>
          <Card className="p-4">
            <p className="flex flex-wrap items-center gap-2 text-[13px]">
              <Chip tone={strong ? "amber" : "grey"}>
                {strong ? "Strong match" : "Possible match"}
              </Chip>
              <span className="text-crm-muted">{reasons.join(", ")}</span>
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                [a, b],
                [b, a],
              ].map(([keep, drop]) => (
                <Side key={keep!.id} keep={keep!} drop={drop!} kind={kind} />
              ))}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function Side({ keep, drop, kind }: { keep: CompanyMatch; drop: CompanyMatch; kind: OwnerKind }) {
  const base = kind === "supplier" ? "/admin/suppliers" : "/admin/customers";
  return (
    <div className="flex flex-col gap-2 rounded-[12px] border border-crm-line p-3">
      <Link href={`${base}/${keep.id}`} className="font-semibold text-primary hover:underline">
        {keep.name}
      </Link>
      {keep.detail && <p className="text-xs break-words text-crm-muted">{keep.detail}</p>}
      <div className="mt-auto pt-1">
        <ActionButton
          action={mergeAction}
          fields={{ kind, keep: keep.id, drop: drop.id }}
          pendingLabel="Merging…"
          className={cn(btn.base, btn.outline, btn.small)}
        >
          Keep this, merge the other in
        </ActionButton>
      </div>
    </div>
  );
}
