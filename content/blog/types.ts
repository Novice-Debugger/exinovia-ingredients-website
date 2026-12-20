/**
 * Blogs & Articles. Each article lives in `content/blog/articles/<slug>.ts`; the list in
 * `content/blog/index.ts` sets the order (newest first).
 */

export const articleCategories = {
  "ingredient-profiles": "Ingredient profiles",
  "buying-guides": "Buying guides",
  "ingredient-basics": "Ingredient basics",
  "industry-insights": "Industry insights",
} as const;

export type ArticleCategory = keyof typeof articleCategories;

export interface ArticleSection {
  /** Anchor for the "In this article" list, e.g. "typical-usage-levels". */
  id: string;
  heading: string;
  /**
   * Paragraphs of plain text. A link to a catalogue ingredient is written as
   * `[link text](ingredient:<catalogue slug>)`; other links as `[text](https://…)`.
   */
  paragraphs: string[];
  /** Optional bullet list shown after the paragraphs. */
  bullets?: string[];
}

export interface Article {
  slug: string;
  title: string;
  /** One or two sentences for cards and the meta description (under 160 characters). */
  excerpt: string;
  category: ArticleCategory;
  /** The ingredient the article is about, shown on cards and in "Articles by ingredient". */
  topic: string;
  readMinutes: number;
  /** ISO date, e.g. "2026-12-15". */
  updated: string;
  /** Photo under `public/images/blog/`, e.g. "/images/blog/niacinamide-in-skin-care.webp". */
  image: string;
  /** Short description of the photo for screen readers. */
  imageAlt: string;
  /** The ingredient promoted in the "Source this ingredient" card (catalogue slug). */
  sourceIngredient?: string;
  /** "Quick reference · as commonly reported" table at the top of the article. */
  quickReference?: { label: string; value: string }[];
  /** First paragraph, shown above the quick reference. Same link syntax as sections. */
  intro: string;
  sections: ArticleSection[];
  /** "Sources & further reading". */
  sources: { title: string; publisher: string; url: string }[];
  /** Catalogue slugs for "Ingredients mentioned in this article". */
  mentioned: string[];
}
