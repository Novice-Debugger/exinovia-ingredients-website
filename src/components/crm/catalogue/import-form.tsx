"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  applyCatalogueImportAction,
  checkCatalogueImportAction,
  type CatalogueImportCheck,
} from "@/app/admin/catalogue/actions";
import { ActionForm } from "@/components/admin/action-form";
import { cn } from "@/lib/utils";
import { btn } from "../ui";

/** Catalogue spreadsheet: upload → check (what would be added or updated) → save as drafts. */
export function CatalogueImportForm() {
  const [check, checkAction, checking] = useActionState(
    checkCatalogueImportAction,
    {} as CatalogueImportCheck,
  );
  const [saved, setSaved] = useState<string | undefined>();

  return (
    <div className="mt-6 space-y-6">
      <form
        action={(data) => {
          setSaved(undefined);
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
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            className="mt-2 block w-full text-sm text-ink file:mr-3 file:h-10 file:rounded-[10px] file:border-0 file:bg-primary-soft file:px-4 file:font-semibold file:text-primary"
          />
        </label>
        <button type="submit" disabled={checking} className={cn(btn.base, btn.primary, "mt-4")}>
          {checking ? "Checking…" : "Check file"}
        </button>
        {check.ok === false && check.message && (
          <div
            role="alert"
            className="mt-4 rounded-[10px] border border-crm-red/30 bg-crm-red-soft px-3 py-2 text-sm text-ink"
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
            {saved ? "Saved as drafts" : "Ready to save"}
          </h2>
          <p className="mt-1 text-sm text-crm-muted">
            {check.fileName}
            {check.sheet && check.sheet !== check.fileName && <> · sheet “{check.sheet}”</>} ·{" "}
            {check.dataRows} row{check.dataRows === 1 ? "" : "s"} read
          </p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            <Stat label="New ingredients" value={check.added} />
            <Stat label="Ingredients updated" value={check.updated} />
            <Stat label="Rows with no change" value={check.unchanged} />
          </dl>

          {check.ignoredColumns && check.ignoredColumns.length > 0 && (
            <p className="mt-3 text-xs text-crm-muted">
              Columns not used: {check.ignoredColumns.join(", ")}. Use the column names from the
              downloaded file.
            </p>
          )}

          {check.sample && check.sample.length > 0 && (
            <>
              <h3 className="mt-5 text-sm font-bold text-ink">First changes in the file</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {check.sample.map((s, i) => (
                  <li key={i} className="text-crm-muted">
                    <span className="font-medium text-ink">{s.name}</span> ·{" "}
                    {s.action === "add" ? (
                      <span className="font-semibold text-crm-green">new</span>
                    ) : (
                      <>changes {s.fields.join(", ")}</>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}

          {check.problems && check.problems.length > 0 && (
            <div className="mt-5 rounded-[10px] border border-crm-line bg-crm-head p-3 text-sm text-ink">
              <p className="font-semibold">
                {check.problems.length} problem{check.problems.length === 1 ? "" : "s"} found. Those
                rows or values are left out; the rest is saved.
              </p>
              <Problems problems={check.problems} />
            </div>
          )}

          {saved ? (
            <div
              role="status"
              className="mt-5 rounded-[10px] border border-crm-green/30 bg-crm-green-soft px-3 py-2 text-sm text-ink"
            >
              {saved}{" "}
              <Link
                href="/admin/catalogue?tab=changes"
                className="font-semibold text-primary underline"
              >
                Review the changes
              </Link>
            </div>
          ) : (
            <ActionForm
              action={async (state, data) => {
                const result = await applyCatalogueImportAction(state, data);
                if (result.ok) setSaved(result.message);
                return result;
              }}
              submitLabel="Save as drafts"
              pendingLabel="Saving…"
              className="mt-5"
            >
              <input type="hidden" name="id" value={check.id} />
              <p className="mb-3 text-sm text-crm-muted">
                Nothing goes on the website until someone clicks “Make it live on website”.
              </p>
            </ActionForm>
          )}
        </section>
      )}
    </div>
  );
}

function Problems({ problems }: { problems: string[] }) {
  return (
    <ul className="mt-2 max-h-60 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs text-crm-body">
      {problems.map((p, i) => (
        <li key={i}>{p}</li>
      ))}
    </ul>
  );
}

function Stat({ label, value }: { label: string; value?: number }) {
  return (
    <div className="rounded-[10px] bg-crm-head p-3">
      <dt className="text-xs font-semibold tracking-wide text-crm-muted uppercase">{label}</dt>
      <dd className="mt-1 font-display text-2xl font-extrabold text-crm-navy">{value ?? 0}</dd>
    </div>
  );
}
