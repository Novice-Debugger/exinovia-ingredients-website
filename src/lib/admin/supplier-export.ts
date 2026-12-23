import { csvCell } from "@/lib/enquiry/present";
import { labelOf, priceUnits, supplierStatuses, supplierTypes } from "./supplier-values";
import type { Supplier, SupplierIngredient } from "./suppliers";

/**
 * CSV export of the supplier database, one row per supplier and ingredient. The columns are the
 * ones the import understands, so an export can be edited in Excel and imported back.
 */

export const SUPPLIER_CSV_HEADER = [
  "Supplier name",
  "Type",
  "Status",
  "Contact person",
  "Email",
  "Other emails",
  "Phone",
  "Website",
  "GSTIN",
  "Address",
  "City",
  "State",
  "Country",
  "Certifications",
  "Rating",
  "Payment terms",
  "Notes",
  "Ingredient",
  "Grade",
  "Price",
  "Currency",
  "Price unit",
  "MOQ (kg)",
  "Lead time (days)",
  "Ingredient notes",
];

const toCsv = (rows: unknown[][]) =>
  "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";

export function suppliersToCsv(
  suppliers: (Supplier & { ingredients: SupplierIngredient[] })[],
): string {
  const rows: unknown[][] = [SUPPLIER_CSV_HEADER];
  for (const s of suppliers) {
    const details = [
      s.name,
      labelOf(supplierTypes, s.type),
      labelOf(supplierStatuses, s.status),
      s.contactName,
      s.email,
      s.extraEmails,
      s.phone,
      s.website,
      s.gstin,
      s.address,
      s.city,
      s.state,
      s.country,
      s.certifications.join(", "),
      s.rating,
      s.paymentTerms,
      s.notes,
    ];
    if (s.ingredients.length === 0) rows.push(details);
    for (const i of s.ingredients)
      rows.push([
        ...details,
        i.name,
        i.grade,
        i.price,
        i.price === undefined ? "" : i.currency,
        i.price === undefined ? "" : labelOf(priceUnits, i.priceUnit).replace(/^per /, ""),
        i.moqKg,
        i.leadTimeDays,
        i.notes,
      ]);
  }
  return toCsv(rows);
}

/** An empty sheet with the columns and two example rows, for starting a new import. */
export function supplierTemplateCsv(): string {
  return toCsv([
    SUPPLIER_CSV_HEADER,
    [
      "Example Botanicals Pvt Ltd",
      "Manufacturer",
      "Active",
      "Priya Sharma",
      "sales@example.com",
      "",
      "+91 98765 43210",
      "example.com",
      "27ABCDE1234F1Z5",
      "",
      "Pune",
      "Maharashtra",
      "India",
      "ISO 22000, GMP, FSSAI, Halal",
      4,
      "30 days credit",
      "Delete these example rows before importing",
      "Ashwagandha Extract",
      "5% withanolides",
      1800,
      "INR",
      "kg",
      25,
      7,
      "",
    ],
    [
      "Example Botanicals Pvt Ltd",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "Turmeric Extract",
      "95% curcuminoids",
      2400,
      "INR",
      "kg",
      25,
      10,
      "",
    ],
  ]);
}
