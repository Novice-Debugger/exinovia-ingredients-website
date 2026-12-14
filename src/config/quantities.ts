export interface QuantityUnit {
  id: string;
  label: string;
  /** Smallest quantity a customer may enter in this unit (a quiet validation rule, not marketing copy). */
  min: number;
  step: number;
}

export interface QuantityConfig {
  units: readonly QuantityUnit[];
  defaultUnit: string;
  maxQuantity: number;
  /** Maximum ingredient rows in one multiple-requirements enquiry. */
  maxLines: number;
  /** Timezone used for reference numbers and timestamps in emails. */
  timeZone: string;
}

export const quantityConfig: QuantityConfig = {
  units: [
    { id: "g", label: "g", min: 10, step: 1 },
    { id: "kg", label: "kg", min: 0.01, step: 0.01 },
    { id: "ml", label: "ml", min: 10, step: 1 },
    { id: "l", label: "L", min: 0.01, step: 0.01 },
    { id: "pcs", label: "pcs", min: 1, step: 1 },
  ],
  defaultUnit: "kg",
  maxQuantity: 1_000_000,
  maxLines: 50,
  timeZone: "Asia/Kolkata",
};
