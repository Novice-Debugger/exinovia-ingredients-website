/** Serializable product info passed from server components to quote-list client components. */
export interface QuoteProductSummary {
  slug: string;
  name: string;
  categoryName?: string;
  optionLabel?: string;
  optionValues?: string[];
}
