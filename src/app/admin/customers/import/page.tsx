import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CustomerImportForm } from "@/components/crm/customer-import-form";
import { requireUser } from "@/lib/admin/session";
import { CUSTOMER_CSV_HEADER } from "@/lib/crm/customer-import";

export const metadata: Metadata = { title: "Import customers" };

export default async function ImportCustomersPage() {
  await requireUser();
  return (
    <div className="max-w-3xl">
      <Link href="/admin/customers" className="text-sm font-semibold text-primary hover:underline">
        ← All customers
      </Link>
      <h1 className="mt-2 font-display text-[22px] font-extrabold text-crm-navy sm:text-[26px]">
        Import customers from a spreadsheet
      </h1>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-crm-muted">
        <li>
          Upload an Excel workbook (.xlsx) or CSV file. The first row holds the column names; one of
          them must be the company, contact name or email.
        </li>
        <li>Use one row per customer. Type is Buyer or Referral partner; blank means Buyer.</li>
        <li>Check the file: nothing is saved until you choose “Import now”.</li>
      </ol>
      <p className="mt-3 text-sm text-crm-muted">
        Importing never deletes anything. A customer that is already here (same email, phone or
        company) gets the sheet’s filled-in values; blank cells leave what is saved. An export from
        the Customers page can be edited in Excel and imported back.
      </p>
      <a
        href="/api/admin/customers/template"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        <Download className="size-4" aria-hidden="true" /> Download a template (CSV, opens in Excel)
      </a>
      <details className="mt-2 text-sm text-crm-muted">
        <summary className="w-fit cursor-pointer font-semibold text-primary">
          Columns it understands
        </summary>
        <p className="mt-2">
          {CUSTOMER_CSV_HEADER.join(" · ")}. Similar names work too, for example “Company name”,
          “Contact person”, “E-mail ID”, “Mobile”, “GST No.” or “Remarks”.
        </p>
      </details>
      <CustomerImportForm />
    </div>
  );
}
