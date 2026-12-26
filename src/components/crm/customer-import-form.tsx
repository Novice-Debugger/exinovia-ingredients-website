"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  applyCustomerImportAction,
  checkCustomerImportAction,
  type CustomerImportCheck,
} from "@/app/admin/customers/actions";
import { ActionForm } from "@/components/admin/action-form";
import { cn } from "@/lib/utils";

const FIELD_LABELS: Record<string, string> = {
  type: "Type",
  name: "Contact name",
  organisation: "Company",
  email: "Email",
  phone: "Phone",
  city: "City",
  gstin: "GSTIN",
  notes: "Notes",
};

/** Customers: upload → check (a summary of what would change) → import. */
export function CustomerImportForm() {
  const [check, checkAction, checking] = useActionState(
    checkCustomerImportAction,
    {} as CustomerImportCheck,
  );
  const [imported, setImported] = useState<string | undefined>();

  return (
    <div className="mt-6 space-y-6">
      <form
        action={(data) => {
          setImported(undefined);
          return checkAction(data);
        }}
        className="rounded-[14px] border border-crm-line bg-canvas p-6"
      >
        <label className="block">
          <span className="text-sm font-medium text-ink">
            Spreadsheet (.xlsx or .csv, up to 3.5 MB)
          </span>
          <input
            type="file"
            name="file"
            required
            accept=".xlsx,.csv,.tsv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            className="mt-2 block w-full text-sm text-ink file:mr-3 file:h-10 file:rounded-[10px] file:border-0 file:bg-primary-soft file:px-4 file:font-semibold file:text-primary"
          />
        </label>
        <button
          type="submit"
          disabled={checking}
          className="mt-4 inline-flex h-10 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {checking ? "Checking…" : "Check file"}
        </button>
        {check.ok === false && check.message && (
          <div
            role="alert"
            className="mt-4 rounded-[10px] border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-ink"
          >
            {check.message}
            {check.problems && check.problems.length > 0 && <Problems problems={check.problems} />}
          </div>
        )}
      </form>

      {check.ok && check.id && (
        <section
          aria-labelledby="check-title"
          className="rounded-[14px] border border-crm-line bg-canvas p-6"
        >
          <h2 id="check-title" className="text-lg font-bold text-ink">
            {imported ? "Imported" : "Ready to import"}
          </h2>
          <p className="mt-1 text-sm text-crm-muted">
            {check.fileName}
            {check.sheet && check.sheet !== check.fileName && <> · sheet “{check.sheet}”</>} ·{" "}
            {check.dataRows} row
            {check.dataRows === 1 ? "" : "s"} read
          </p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <Stat label="New customers" value={check.newCustomers} />
            <Stat label="Customers updated" value={check.updatedCustomers} />
          </dl>

          <h3 className="mt-5 text-sm font-bold text-ink">Columns used</h3>
          <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
            {check.columns?.map((c) => (
              <li key={c.header} className="rounded bg-crm-head px-2 py-1 text-crm-muted">
                {c.header} →{" "}
                <span className="font-semibold text-ink">{FIELD_LABELS[c.field] ?? c.field}</span>
              </li>
            ))}
          </ul>
          {check.ignoredColumns && check.ignoredColumns.length > 0 && (
            <p className="mt-2 text-xs text-ink-subtle">
              Not used: {check.ignoredColumns.join(", ")}. Rename a column to one of the names in
              the template to use it.
            </p>
          )}

          {check.sample && check.sample.length > 0 && (
            <>
              <h3 className="mt-5 text-sm font-bold text-ink">First customers in the file</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {check.sample.map((s, i) => (
                  <li key={i} className="text-crm-muted">
                    <span className="font-medium text-ink">{s.name}</span> · {s.type} ·{" "}
                    <span className={cn(s.existing ? "text-crm-muted" : "text-success")}>
                      {s.existing ? "already here, will be updated" : "new"}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {check.problems && check.problems.length > 0 && (
            <div className="mt-5 rounded-[10px] border border-crm-line bg-crm-head p-3 text-sm text-ink">
              <p className="font-semibold">
                {check.problems.length} value{check.problems.length === 1 ? " was" : "s were"} left
                out. The rest of each row is still imported.
              </p>
              <Problems problems={check.problems} />
            </div>
          )}

          {imported ? (
            <div
              role="status"
              className="mt-5 rounded-[10px] border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
            >
              {imported}{" "}
              <Link href="/admin/customers" className="font-semibold text-primary underline">
                See the customers
              </Link>
            </div>
          ) : (
            <ActionForm
              action={async (state, data) => {
                const result = await applyCustomerImportAction(state, data);
                if (result.ok) setImported(result.message);
                return result;
              }}
              submitLabel="Import now"
              pendingLabel="Importing…"
              className="mt-5"
            >
              <input type="hidden" name="id" value={check.id} />
              {check.sameCompany && check.sameCompany.length > 0 && (
                <fieldset className="mb-4 rounded-[10px] border border-crm-amber-edge/50 bg-crm-amber-soft p-3">
                  <legend className="px-1 text-sm font-bold text-ink">
                    {check.sameCompany.length} new{" "}
                    {check.sameCompany.length === 1 ? "person works" : "people work"} at a company
                    already here
                  </legend>
                  <p className="text-xs text-crm-muted">
                    Tick to add them as a contact of that customer. Unticked, they are added as a
                    new customer.
                  </p>
                  <ul className="mt-2 max-h-64 space-y-1.5 overflow-y-auto text-sm">
                    {check.sameCompany.map((m) => (
                      <li key={m.index}>
                        <label className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            name={`join:${m.index}`}
                            value={m.id}
                            className="mt-1 size-4 accent-primary"
                          />
                          <span>
                            Add <span className="font-medium text-ink">{m.person}</span>
                            {m.person !== m.email && (
                              <span className="text-crm-muted"> ({m.email})</span>
                            )}{" "}
                            as a contact of{" "}
                            <span className="font-semibold text-ink">{m.company}</span>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </fieldset>
              )}
            </ActionForm>
          )}
        </section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value?: number }) {
  return (
    <div className="rounded-[10px] bg-crm-head p-3">
      <dt className="text-xs font-semibold tracking-wide text-crm-muted uppercase">{label}</dt>
      <dd className="mt-1 font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
        {value ?? 0}
      </dd>
    </div>
  );
}

function Problems({ problems }: { problems: string[] }) {
  return (
    <ul className="mt-2 max-h-56 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs text-crm-muted">
      {problems.map((p, i) => (
        <li key={i}>{p}</li>
      ))}
    </ul>
  );
}
