import { CrmForm } from "@/components/crm/crm-form";
import { field } from "@/components/crm/ui";
import type { CatalogModel, ModelProduct } from "@/lib/catalog/model";
import { saveIngredientAction } from "../actions";

/** Add or edit a website ingredient. Lists are one value per line. */
export function IngredientForm({ model, item }: { model: CatalogModel; item?: ModelProduct }) {
  const p = item?.product;
  const productName = (slug: string) => model.products.get(slug)?.product.name ?? slug;
  return (
    <CrmForm action={saveIngredientAction} submitLabel={item ? "Save changes" : "Add ingredient"}>
      <input type="hidden" name="slug" value={p?.slug ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text name="name" label="Name" required defaultValue={p?.name} wide />
        <label>
          <span className={field.label}>Category (required)</span>
          <select
            name="category"
            required
            defaultValue={item?.category ?? ""}
            className={field.input}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {model.segments.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <Text
          name="form"
          label="Form"
          defaultValue={p?.form}
          hint="For example Powder, Liquid, Oil."
        />
        <Text name="inci" label="INCI name" defaultValue={p?.inci} />
        <Text name="cas" label="CAS number" defaultValue={p?.cas} />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Lines
          name="publicNames"
          label="Also known as (shown on the website)"
          values={item?.publicNames}
          hint="One name per line."
        />
        <Lines
          name="crmNames"
          label="CRM-only names (never shown)"
          values={item?.crmNames}
          hint="Spellings or strengths suppliers and customers use. One per line."
        />
      </div>

      <fieldset className="mt-4">
        <legend className={field.label}>Industries</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {model.industries.map((i) => (
            <label key={i.id} className="flex items-center gap-2 text-sm text-crm-body">
              <input
                type="checkbox"
                name="industries"
                value={i.id}
                defaultChecked={p?.industries.includes(i.id)}
                className="size-4"
              />
              {i.name}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Lines name="uses" label="Uses" values={p?.uses} hint="One use per line." />
        <Lines
          name="specifications"
          label="Specifications"
          values={p?.specifications.map((s) => `${s.label}: ${s.value}`)}
          hint="One per line, as “Label: Value”, for example “Assay: 98%”."
        />
        <Text
          name="optionLabel"
          label="Pack option name"
          defaultValue={p?.options?.label}
          hint="For example “Grade” or “Strength”. Leave blank if there are none."
        />
        <Lines
          name="optionValues"
          label="Pack option values"
          values={p?.options?.values}
          hint="One value per line."
          rows={3}
        />
        <Lines
          name="formulatedWith"
          label="Formulated with"
          values={p?.formulatedWith.map(productName)}
          hint="Other ingredients in this catalogue, one exact name per line (shown as links)."
        />
        <Lines
          name="alsoUsedWith"
          label="Also used with"
          values={p?.alsoUsedWith}
          hint="Free text, one per line (not linked)."
        />
      </div>
    </CrmForm>
  );
}

function Text({
  name,
  label,
  defaultValue,
  required,
  hint,
  wide,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  required?: boolean;
  hint?: string;
  wide?: boolean;
}) {
  return (
    <label className={wide ? "sm:col-span-1" : undefined}>
      <span className={field.label}>
        {label}
        {required && " (required)"}
      </span>
      <input
        name={name}
        defaultValue={defaultValue ?? ""}
        required={required}
        className={field.input}
      />
      {hint && <span className={field.hint}>{hint}</span>}
    </label>
  );
}

function Lines({
  name,
  label,
  values,
  hint,
  rows = 4,
}: {
  name: string;
  label: string;
  values?: string[];
  hint?: string;
  rows?: number;
}) {
  return (
    <label>
      <span className={field.label}>{label}</span>
      <textarea
        name={name}
        rows={rows}
        defaultValue={(values ?? []).join("\n")}
        className={field.textarea}
      />
      {hint && <span className={field.hint}>{hint}</span>}
    </label>
  );
}
