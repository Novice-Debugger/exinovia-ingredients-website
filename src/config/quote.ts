export interface QuantityUnit {
  id: string;
  label: string;
  /** Smallest quantity a customer may request in this unit. */
  min: number;
  step: number;
}

export interface QuoteConfig {
  units: readonly QuantityUnit[];
  defaultUnit: string;
  defaultQuantity: number;
  /** Human-readable minimum, shown only in validation messages (not used as marketing copy). */
  minimumOrderLabel: string;
  maxItems: number;
  maxQuantity: number;
  /** Prefix for quote reference numbers, e.g. EXQ-20261206-7KQ2. */
  referencePrefix: string;
  /** Browser storage key for the requirements list. Bump the version if the stored shape changes. */
  storageKey: string;
  /** Timezone used for timestamps in notification emails. */
  timeZone: string;
}

export const quoteConfig: QuoteConfig = {
  units: [
    { id: "g", label: "g", min: 10, step: 1 },
    { id: "kg", label: "kg", min: 0.01, step: 0.01 },
    { id: "ml", label: "ml", min: 10, step: 1 },
    { id: "l", label: "L", min: 0.01, step: 0.01 },
    { id: "pcs", label: "pcs", min: 1, step: 1 },
  ],
  defaultUnit: "kg",
  defaultQuantity: 1,
  minimumOrderLabel: "10 g",
  maxItems: 50,
  maxQuantity: 1_000_000,
  referencePrefix: "EXQ",
  storageKey: "exinovia.quote-list.v1",
  timeZone: "Asia/Kolkata",
};
