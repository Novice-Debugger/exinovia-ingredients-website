"use client";

import { useState } from "react";
import { quoteConfig } from "@/config/quote";
import { controlStyles } from "@/components/ui/form-controls";
import { getUnit } from "@/lib/quote/units";
import { cn } from "@/lib/utils";

/**
 * Quantity + unit picker. Keeps the raw text locally so users can type freely ("0.", "1.5")
 * and reports parsed numbers upward.
 */
export function QuantityInput({
  id,
  quantity,
  unit,
  onChange,
  hasError,
  describedBy,
  className,
}: {
  id: string;
  quantity: number;
  unit: string;
  onChange: (next: { quantity: number; unit: string }) => void;
  hasError?: boolean;
  describedBy?: string;
  className?: string;
}) {
  const [text, setText] = useState(String(quantity));
  const [lastQuantity, setLastQuantity] = useState(quantity);
  // Sync when the quantity changes from outside (e.g. another tab), without clobbering typing.
  if (quantity !== lastQuantity) {
    setLastQuantity(quantity);
    if (Number(text) !== quantity) setText(String(quantity));
  }
  const step = getUnit(unit)?.step ?? 1;

  return (
    <div className={cn("flex", className)}>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step={step}
        value={text}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy}
        onChange={(event) => {
          setText(event.target.value);
          const parsed = Number(event.target.value);
          setLastQuantity(parsed);
          onChange({ quantity: event.target.value === "" ? 0 : parsed, unit });
        }}
        className={controlStyles(hasError, "h-10 w-24 rounded-r-none tabular-nums")}
      />
      <select
        aria-label="Unit"
        value={unit}
        onChange={(event) => onChange({ quantity: Number(text) || 0, unit: event.target.value })}
        className={controlStyles(hasError, "h-10 w-20 rounded-l-none border-l-0 pr-1")}
      >
        {quoteConfig.units.map((u) => (
          <option key={u.id} value={u.id}>
            {u.label}
          </option>
        ))}
      </select>
    </div>
  );
}
