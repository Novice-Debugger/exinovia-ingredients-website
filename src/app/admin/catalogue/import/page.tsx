import { Download } from "lucide-react";
import type { Metadata } from "next";
import { CatalogueImportForm } from "@/components/crm/catalogue/import-form";
import { PageHeader } from "@/components/crm/ui";
import { requireUser } from "@/lib/admin/session";
import { SHEET_COLUMNS } from "@/lib/crm/catalogue-sheet";

export const metadata: Metadata = { title: "Catalogue spreadsheet" };

export default async function CatalogueImportPage() {
  await requireUser();
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <PageHeader
        title="Catalogue spreadsheet"
        description="Download the catalogue as Excel, edit it, and upload it to add or update ingredients."
        crumbs={[{ href: "/admin/catalogue", label: "Website catalogue" }]}
      />
      <ol className="list-decimal space-y-1 pl-5 text-sm text-crm-muted">
        <li>Download the catalogue. It includes unpublished drafts and a “How to use” sheet.</li>
        <li>
          To add an ingredient, add a row with Name and Category and leave Web address blank. To
          update one, keep its Web address and change the cells you want; blank cells keep what is
          saved.
        </li>
        <li>
          Upload the file and check the summary. Nothing is saved until you choose “Save as drafts”.
        </li>
        <li>Review the drafts, then click “Make it live on website” on the catalogue page.</li>
      </ol>
      <p className="text-sm text-crm-muted">
        Uploading never removes ingredients. To remove some, tick them in the ingredient list and
        choose “Remove selected”.
      </p>
      <a
        href="/api/admin/catalogue/export"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        <Download className="size-4" aria-hidden="true" /> Download the catalogue (Excel)
      </a>
      <details className="text-sm text-crm-muted">
        <summary className="w-fit cursor-pointer font-semibold text-primary">Columns</summary>
        <p className="mt-2">{SHEET_COLUMNS.map((c) => c.header).join(" · ")}</p>
      </details>
      <CatalogueImportForm />
    </div>
  );
}
