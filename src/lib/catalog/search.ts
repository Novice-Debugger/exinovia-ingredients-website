/**
 * Lightweight client-side product search. Pure functions only; safe to import in client components.
 *
 * The catalog is small (hundreds of items), so an in-memory scan with simple relevance scoring is
 * fast and needs no external service. Swap `searchProducts` for an API call if the catalog grows large.
 */

export interface SearchDocument {
  slug: string;
  name: string;
  aka: string[];
  categorySlug: string;
  categoryName: string;
  /** Extra searchable text such as botanical names or INCI names. */
  keywords: string[];
}

interface IndexedDocument {
  doc: SearchDocument;
  name: string;
  nameWords: string[];
  aka: string[];
  rest: string;
}

export interface SearchIndex {
  entries: IndexedDocument[];
}

export function normalize(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, " ")
    .trim();
}

export function createSearchIndex(docs: readonly SearchDocument[]): SearchIndex {
  return {
    entries: docs.map((doc) => {
      const name = normalize(doc.name);
      return {
        doc,
        name,
        nameWords: name.split(" "),
        aka: doc.aka.map(normalize),
        rest: normalize([doc.categoryName, ...doc.keywords].join(" ")),
      };
    }),
  };
}

function scoreEntry(entry: IndexedDocument, query: string, tokens: string[]): number {
  if (entry.name === query) return 1000;
  let score = 0;
  if (entry.name.startsWith(query)) score += 500;
  else if (entry.name.includes(query)) score += 300;
  if (entry.aka.some((a) => a === query || a.startsWith(query))) score += 250;

  for (const token of tokens) {
    if (entry.nameWords.some((w) => w.startsWith(token))) score += 60;
    else if (entry.name.includes(token)) score += 30;
    else if (entry.aka.some((a) => a.includes(token))) score += 20;
    else if (entry.rest.includes(token)) score += 5;
    else return 0; // every token must match somewhere
  }
  return score;
}

export interface SearchOptions {
  limit?: number;
  categorySlug?: string;
}

export function searchProducts(
  index: SearchIndex,
  rawQuery: string,
  { limit = 50, categorySlug }: SearchOptions = {},
): SearchDocument[] {
  const query = normalize(rawQuery);
  if (!query) return [];
  const tokens = query.split(" ");

  return index.entries
    .filter((entry) => !categorySlug || entry.doc.categorySlug === categorySlug)
    .map((entry) => ({ entry, score: scoreEntry(entry, query, tokens) }))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.doc.name.localeCompare(b.entry.doc.name))
    .slice(0, limit)
    .map((result) => result.entry.doc);
}
