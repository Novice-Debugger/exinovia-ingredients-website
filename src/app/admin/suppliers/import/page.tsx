import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ImportForm } from "@/components/admin/import-form";
import { requireUser } from "@/lib/admin/session";
import { SUPPLIER_CSV_HEADER } from "@/lib/admin/supplier-export";

export const metadata: Metadata = { title: "Import suppliers" };

export default function ImportPage() {
  return (
    <Suspense fallback={<div className="h-96 rounded-[14px] bg-canvas" />}>
      <Import />
    </Suspense>
  );
}

async function Import() {
  await connection();
  await requireUser();
  return (
    <div className="max-w-3xl">
      <Link href="/admin/suppliers" className="text-sm font-semibold text-primary hover:underline">
        ← All suppliers
      </Link>
      <h1 className="mt-2 font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
        Import suppliers from a spreadsheet
      </h1>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-crm-muted">
        <li>
          Upload an Excel workbook (.xlsx) or CSV file. The first row holds the column names; one of
          them must be the supplier name.
        </li>
        <li>
          Use one row per supplier and ingredient. Supplier details can repeat on each row or be
          left blank under the first one. An “Ingredients” column can also list several names
          separated by commas.
        </li>
        <li>Check the file: nothing is saved until you choose “Import now”.</li>
      </ol>
      <p className="mt-3 text-sm text-crm-muted">
        Importing never deletes anything. A supplier that is already here (same email, GSTIN or
        name) gets the sheet’s filled-in values; blank cells leave what is saved. Ingredient names
        are linked to the catalogue when they match a catalogue name or one of its other names.
      </p>
      <a
        href="/api/admin/suppliers/template"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        <Download className="size-4" aria-hidden="true" /> Download a template (CSV, opens in Excel)
      </a>
      <details className="mt-2 text-sm text-crm-muted">
        <summary className="w-fit cursor-pointer font-semibold text-primary">
          Columns it understands
        </summary>
        <p className="mt-2">
          {SUPPLIER_CSV_HEADER.join(" · ")}. Similar names work too, for example “Company”, “E-mail
          ID”, “GST No.”, “Products”, “Rate”, “Minimum order” or “Delivery time”. Prices may include
          ₹ or “/kg”; minimum orders may be written as “500 g” or “1 MT”; lead times as “2 weeks”.
        </p>
      </details>

      <ImportForm />
    </div>
  );
}
