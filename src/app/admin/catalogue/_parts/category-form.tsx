import { CrmForm } from "@/components/crm/crm-form";
import { field } from "@/components/crm/ui";
import { Icon, iconNames } from "@/components/ui/icon";
import { CATEGORY_IMAGES } from "@/lib/catalog/image-choices";
import type { SegmentData } from "@/lib/catalog/schema";
import { saveCategoryAction } from "../actions";

/** Add or edit a website category. Images and icons are chosen from those already on the site. */
export function CategoryForm({ segment }: { segment?: SegmentData }) {
  const images =
    segment && !CATEGORY_IMAGES.includes(segment.image)
      ? [segment.image, ...CATEGORY_IMAGES]
      : CATEGORY_IMAGES;
  return (
    <CrmForm action={saveCategoryAction} submitLabel={segment ? "Save changes" : "Add category"}>
      <input type="hidden" name="id" value={segment?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text
          name="label"
          label="Label"
          required
          defaultValue={segment?.label}
          hint="Used in menus and lists, e.g. “Herbal extracts”."
        />
        <Text
          name="name"
          label="Page heading"
          defaultValue={segment?.name}
          hint="Full name on the category page, e.g. “Herbal Extracts”. Blank uses the label."
        />
        <Text
          name="shortLabel"
          label="Short label"
          defaultValue={segment?.shortLabel}
          hint="For tight spaces, e.g. “Herbal”. Blank uses the label."
        />
        <Text
          name="listLabel"
          label="Menu label (optional)"
          defaultValue={segment?.listLabel}
          hint="Only if the menu should say something else."
        />
        <Text
          name="noun"
          label="Describes one ingredient as"
          defaultValue={segment?.noun}
          hint="Used in sentences, e.g. “a herbal extract”. Blank uses “an ingredient”."
        />
        <Text
          name="imageAlt"
          label="Image description"
          defaultValue={segment?.imageAlt}
          hint="What the image shows, for screen readers."
        />
      </div>
      <label className="mt-4 block">
        <span className={field.label}>Description (required)</span>
        <textarea
          name="description"
          required
          rows={3}
          defaultValue={segment?.description ?? ""}
          className={field.textarea}
        />
        <span className={field.hint}>
          One or two sentences shown on the category page and cards.
        </span>
      </label>

      <fieldset className="mt-4">
        <legend className={field.label}>Image (required)</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((src) => (
            <label
              key={src}
              className="flex cursor-pointer flex-col gap-1.5 rounded-[10px] border border-crm-line p-2 text-xs text-crm-muted has-checked:border-primary has-checked:ring-2 has-checked:ring-primary/30"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- small previews of files in public/ */}
              <img
                src={src}
                alt=""
                className="aspect-[4/3] w-full rounded-[6px] object-cover"
                loading="lazy"
              />
              <span className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="image"
                  value={src}
                  required
                  defaultChecked={segment?.image === src}
                  className="size-4"
                />
                <span className="truncate">{src.split("/").pop()}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className={field.label}>Icon (required)</legend>
        <div className="flex flex-wrap gap-2">
          {iconNames.map((name) => (
            <label
              key={name}
              className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-crm-line px-2.5 py-1.5 text-xs text-crm-body has-checked:border-primary has-checked:ring-2 has-checked:ring-primary/30"
            >
              <input
                type="radio"
                name="icon"
                value={name}
                required
                defaultChecked={segment?.icon === name}
                className="size-4"
              />
              <Icon name={name} className="size-[18px] text-primary" aria-hidden="true" />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
    </CrmForm>
  );
}

function Text({
  name,
  label,
  defaultValue,
  required,
  hint,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <label>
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
