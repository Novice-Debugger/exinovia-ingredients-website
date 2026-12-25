import type { ReactNode } from "react";
import { controlStyles } from "@/components/ui/form-controls";
import {
  certificationOptions,
  currencies,
  priceUnits,
  supplierStatuses,
  supplierTypes,
} from "@/lib/admin/supplier-values";
import type { IngredientTerms, Supplier } from "@/lib/admin/suppliers";
import { cn } from "@/lib/utils";

/** Form fields for the supplier database (no state: they sit inside an <ActionForm>). */

const input = (className?: string) => controlStyles(false, cn("mt-1 block h-10 w-full", className));

export function TextField({
  label,
  name,
  defaultValue,
  required,
  type = "text",
  hint,
  className,
  list,
  inputMode,
  placeholder,
  maxLength = 300,
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  required?: boolean;
  type?: string;
  hint?: string;
  className?: string;
  list?: string;
  inputMode?: "decimal" | "numeric" | "email" | "tel" | "url";
  placeholder?: string;
  maxLength?: number;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="text-sm font-medium text-ink">
        {label}
        {!required && <span className="font-normal text-ink-subtle"> (optional)</span>}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        list={list}
        inputMode={inputMode}
        placeholder={placeholder}
        maxLength={maxLength}
        step={type === "number" ? "any" : undefined}
        min={type === "number" ? 0 : undefined}
        autoComplete="off"
        className={input()}
      />
      {hint && <span className="mt-1 block text-xs text-ink-subtle">{hint}</span>}
    </label>
  );
}

export function SelectField({
  label,
  name,
  defaultValue,
  options,
  className,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  options: readonly { id: string; label: string }[];
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="text-sm font-medium text-ink">{label}</span>
      <select name={name} defaultValue={defaultValue} className={input("pr-8")}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-crm-line pt-5 first:border-t-0 first:pt-0">
      <legend className="float-left mb-3 w-full text-sm font-bold tracking-wide text-crm-muted uppercase">
        {title}
      </legend>
      <div className="clear-left grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

const ratingOptions = [
  { id: "", label: "Not rated" },
  ...[5, 4, 3, 2, 1].map((n) => ({
    id: String(n),
    label: `${n} – ${["", "Poor", "Fair", "Good", "Very good", "Excellent"][n]}`,
  })),
];

export function SupplierFields({ supplier }: { supplier?: Supplier }) {
  const others = supplier?.certifications.filter(
    (c) => !(certificationOptions as readonly string[]).includes(c),
  );
  return (
    <div className="space-y-6">
      <Group title="Business">
        <TextField
          label="Supplier name"
          name="name"
          required
          defaultValue={supplier?.name}
          className="sm:col-span-2"
          maxLength={200}
        />
        <SelectField
          label="Type"
          name="type"
          defaultValue={supplier?.type ?? "manufacturer"}
          options={supplierTypes}
        />
        <SelectField
          label="Status"
          name="status"
          defaultValue={supplier?.status ?? "active"}
          options={supplierStatuses}
        />
        <TextField
          label="GSTIN"
          name="gstin"
          defaultValue={supplier?.gstin}
          placeholder="e.g. 27ABCDE1234F1Z5"
          maxLength={20}
        />
        <TextField
          label="Website"
          name="website"
          defaultValue={supplier?.website}
          placeholder="e.g. example.com"
        />
      </Group>
      <Group title="Contact">
        <TextField
          label="Contact person"
          name="contactName"
          defaultValue={supplier?.contactName}
          maxLength={200}
        />
        <TextField
          label="Phone"
          name="phone"
          type="tel"
          defaultValue={supplier?.phone}
          maxLength={100}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          defaultValue={supplier?.email}
          hint="Requests for quotation go here."
          maxLength={200}
        />
        <TextField
          label="Other emails"
          name="extraEmails"
          defaultValue={supplier?.extraEmails}
          hint="Copied on requests. Separate with commas."
          maxLength={1000}
        />
      </Group>
      <Group title="Location">
        <TextField
          label="Address"
          name="address"
          defaultValue={supplier?.address}
          className="sm:col-span-2"
          maxLength={500}
        />
        <TextField label="City" name="city" defaultValue={supplier?.city} maxLength={100} />
        <TextField label="State" name="state" defaultValue={supplier?.state} maxLength={100} />
        <TextField
          label="Country"
          name="country"
          defaultValue={supplier?.country ?? "India"}
          maxLength={100}
        />
      </Group>
      <Group title="Certifications">
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:col-span-2 sm:grid-cols-3 lg:grid-cols-4">
          {certificationOptions.map((c) => (
            <label key={c} className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                name="certifications"
                value={c}
                defaultChecked={supplier?.certifications.includes(c)}
                className="size-4 accent-primary"
              />
              {c}
            </label>
          ))}
        </div>
        <TextField
          label="Other certifications"
          name="otherCertifications"
          defaultValue={others?.join(", ")}
          hint="Separate with commas."
          className="sm:col-span-2"
          maxLength={500}
        />
      </Group>
      <Group title="Commercial">
        <SelectField
          label="Rating"
          name="rating"
          defaultValue={supplier?.rating ? String(supplier.rating) : ""}
          options={ratingOptions}
        />
        <TextField
          label="Payment terms"
          name="paymentTerms"
          defaultValue={supplier?.paymentTerms}
          placeholder="e.g. 50% advance, rest on dispatch"
        />
        <label className="block sm:col-span-2">
          <span className="text-sm font-medium text-ink">
            Notes <span className="font-normal text-ink-subtle">(optional)</span>
          </span>
          <textarea
            name="notes"
            rows={4}
            maxLength={5000}
            defaultValue={supplier?.notes}
            className={controlStyles(false, "mt-1 block w-full py-2")}
          />
        </label>
      </Group>
    </div>
  );
}

/** Grade, price, minimum order, lead time and notes for one ingredient offer. */
export function TermsFields({ terms }: { terms?: IngredientTerms }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <TextField
        label="Grade"
        name="grade"
        defaultValue={terms?.grade}
        placeholder="e.g. 5% withanolides"
        maxLength={120}
      />
      <div className="sm:col-span-1 lg:col-span-1">
        <TextField
          label="Price"
          name="price"
          type="number"
          inputMode="decimal"
          defaultValue={terms?.price}
        />
        <div className="mt-2 flex gap-2">
          <select
            name="currency"
            aria-label="Currency"
            defaultValue={terms?.currency ?? "INR"}
            className={controlStyles(false, "h-9 flex-1")}
          >
            {currencies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            name="priceUnit"
            aria-label="Price per"
            defaultValue={terms?.priceUnit ?? "kg"}
            className={controlStyles(false, "h-9 flex-1")}
          >
            {priceUnits.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <TextField
        label="Minimum order (kg)"
        name="moqKg"
        type="number"
        inputMode="decimal"
        defaultValue={terms?.moqKg}
      />
      <TextField
        label="Lead time (days)"
        name="leadTimeDays"
        type="number"
        inputMode="numeric"
        defaultValue={terms?.leadTimeDays}
      />
      <TextField
        label="Notes"
        name="notes"
        defaultValue={terms?.notes}
        className="sm:col-span-2 lg:col-span-4"
        maxLength={1000}
      />
    </div>
  );
}
