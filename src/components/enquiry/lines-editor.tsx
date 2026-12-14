"use client";

import { microcopy } from "@content/microcopy";
import { Plus, Trash2 } from "lucide-react";
import { controlStyles } from "@/components/ui/form-controls";
import { quantityConfig } from "@/config/quantities";
import type { FieldErrors } from "@/lib/forms/fields";
import { emptyLine, type LineState } from "./line-state";

const labelClass = "text-ink-muted mb-1 block text-xs font-medium";

/** Repeatable ingredient rows plus a paste box for prepared lists (multiple-requirements enquiries). */
export function LinesEditor({
  idPrefix,
  lines,
  onChange,
  pasted,
  onPastedChange,
  errors,
  suggestionsId,
}: {
  idPrefix: string;
  lines: LineState[];
  onChange: (lines: LineState[]) => void;
  pasted: string;
  onPastedChange: (value: string) => void;
  errors: FieldErrors;
  suggestionsId?: string;
}) {
  const update = (key: string, changes: Partial<LineState>) =>
    onChange(lines.map((line) => (line.key === key ? { ...line, ...changes } : line)));

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-ink">{microcopy.multipleTitle}</p>
      <ol className="space-y-3">
        {lines.map((line, index) => {
          const id = `${idPrefix}-line-${index}`;
          const error = (field: string) => errors[`lines.${index}.${field}`];
          const rowError = errors[`lines.${index}`];
          return (
            <li key={line.key} className="rounded-lg border border-line bg-surface/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-subtle">
                  Ingredient {index + 1}
                </span>
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onChange(lines.filter((l) => l.key !== line.key))}
                    className="rounded-control p-1 text-ink-subtle hover:text-danger"
                    aria-label={`Remove ingredient ${index + 1}`}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="mt-2 grid gap-3 @lg:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-name`} className={labelClass}>
                    Ingredient
                  </label>
                  <input
                    id={`${id}-name`}
                    list={suggestionsId}
                    value={line.name}
                    maxLength={160}
                    onChange={(e) => update(line.key, { name: e.target.value })}
                    placeholder="Name, INCI or botanical name"
                    aria-invalid={error("name") ? true : undefined}
                    className={controlStyles(!!error("name"), "h-10 w-full")}
                  />
                  {error("name") && <p className="mt-1 text-xs text-danger">{error("name")}</p>}
                </div>
                <div>
                  <label htmlFor={`${id}-spec`} className={labelClass}>
                    Grade or specification
                  </label>
                  <input
                    id={`${id}-spec`}
                    value={line.specification}
                    maxLength={200}
                    onChange={(e) => update(line.key, { specification: e.target.value })}
                    placeholder="If known"
                    className={controlStyles(false, "h-10 w-full")}
                  />
                </div>
                <div>
                  <label htmlFor={`${id}-qty`} className={labelClass}>
                    Quantity
                  </label>
                  <div className="flex">
                    <input
                      id={`${id}-qty`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={line.quantity}
                      onChange={(e) => update(line.key, { quantity: e.target.value })}
                      placeholder="Optional"
                      aria-invalid={error("quantity") ? true : undefined}
                      className={controlStyles(
                        !!error("quantity"),
                        "h-10 min-w-0 flex-1 rounded-r-none tabular-nums",
                      )}
                    />
                    <select
                      aria-label={`Unit for ingredient ${index + 1}`}
                      value={line.unit}
                      onChange={(e) => update(line.key, { unit: e.target.value })}
                      className={controlStyles(false, "h-10 w-20 rounded-l-none border-l-0")}
                    >
                      {quantityConfig.units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {error("quantity") && (
                    <p className="mt-1 text-xs text-danger">{error("quantity")}</p>
                  )}
                </div>
                <div>
                  <label htmlFor={`${id}-pack`} className={labelClass}>
                    Pack size
                  </label>
                  <input
                    id={`${id}-pack`}
                    value={line.packaging}
                    maxLength={160}
                    onChange={(e) => update(line.key, { packaging: e.target.value })}
                    placeholder="e.g. 5 × 1 kg"
                    className={controlStyles(false, "h-10 w-full")}
                  />
                </div>
              </div>
              {rowError && <p className="mt-2 text-sm text-danger">{rowError}</p>}
            </li>
          );
        })}
      </ol>
      {lines.length < quantityConfig.maxLines && (
        <button
          type="button"
          onClick={() => onChange([...lines, emptyLine()])}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <Plus className="size-4" aria-hidden="true" /> Add another ingredient
        </button>
      )}
      <p className="text-xs text-ink-subtle">{microcopy.quantityHelp}</p>
      <div>
        <label htmlFor={`${idPrefix}-pasted`} className="mb-1.5 block text-sm font-medium text-ink">
          Or paste a prepared list <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <textarea
          id={`${idPrefix}-pasted`}
          rows={4}
          maxLength={10_000}
          value={pasted}
          onChange={(e) => onPastedChange(e.target.value)}
          placeholder={"e.g.\nNiacinamide – 2 kg – 4 × 500 g\nShea butter, unrefined – 10 kg"}
          className={controlStyles(false, "w-full py-2.5 font-mono text-sm")}
        />
        <p className="mt-1 text-xs text-ink-subtle">{microcopy.pasteHelp}</p>
      </div>
      {errors.lines && <p className="text-sm text-danger">{errors.lines}</p>}
    </div>
  );
}
