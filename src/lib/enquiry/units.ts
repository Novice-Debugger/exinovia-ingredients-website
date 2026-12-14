import { quantityConfig, type QuantityUnit } from "@/config/quantities";

export function getUnit(id: string, units: readonly QuantityUnit[] = quantityConfig.units) {
  return units.find((unit) => unit.id === id);
}

export function formatQuantity(quantity: number, unitId: string): string {
  const unit = getUnit(unitId);
  const value = Number.isInteger(quantity)
    ? quantity.toString()
    : quantity.toLocaleString("en-IN", { maximumFractionDigits: 3 });
  return `${value} ${unit?.label ?? unitId}`;
}

/** Returns an error message, or `null` if the quantity is acceptable for the unit. */
export function validateQuantity(
  quantity: number,
  unitId: string,
  config: Pick<typeof quantityConfig, "units" | "maxQuantity"> = quantityConfig,
): string | null {
  const unit = getUnit(unitId, config.units);
  if (!unit) return "Choose a unit";
  if (!Number.isFinite(quantity) || quantity <= 0) return "Enter a positive quantity";
  if (quantity < unit.min) return `Minimum is ${unit.min} ${unit.label}`;
  if (quantity > config.maxQuantity)
    return "Quantity is too large. Please describe it in the notes";
  return null;
}
