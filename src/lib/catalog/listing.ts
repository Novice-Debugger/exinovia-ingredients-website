/**
 * The catalogue list: search, filters, A–Z, sorting and pages. Pure functions shared by the server
 * (first render of any address) and the browser (instant updates), so both always agree.
 */

/** How many ingredients a page can show; the first is the default. */
export const PAGE_SIZES = [12, 25, 50, 100, 500] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = PAGE_SIZES[0];

export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/** The compact row sent to the browser. */
export interface ListingRow {
  slug: string;
  name: string;
  inci?: string;
  cas?: string;
  /** Segment id. */
  category: string;
  /** Positions in the catalogue's list of industries. */
  industries: number[];
  aka?: string[];
  /** Product types it is used in, e.g. "Face creams". */
  uses?: string[];
}

export type ListingSort = "az" | "za" | "category";

export interface ListingState {
  q: string;
  /** Upper-case letter, or "" for all. */
  letter: string;
  /** Industry id, or "" for all. */
  industry: string;
  /** Product type as it appears in addresses, e.g. "face-creams"; "" for all. */
  use: string;
  /** Undefined is the default: best match when searching, otherwise name A–Z. */
  sort?: ListingSort;
  page: number;
  /** Ingredients per page. */
  show: PageSize;
}

/** Reads the state from an address. Unknown values are ignored. */
export function parseListingState(
  params: { getAll(name: string): string[] },
  industryIds: readonly string[],
): ListingState {
  const first = (name: string) => params.getAll(name)[0]?.trim() ?? "";
  const letter = first("letter").toUpperCase();
  const sort = first("sort");
  const industry = first("industry");
  const use = first("use").toLowerCase();
  const page = Number(first("page"));
  const show = Number(first("show"));
  return {
    q: first("q").slice(0, 100),
    letter: LETTERS.includes(letter) ? letter : "",
    industry: industryIds.includes(industry) ? industry : "",
    use: /^[a-z0-9-]{1,80}$/.test(use) ? use : "",
    sort: sort === "az" || sort === "za" || sort === "category" ? sort : undefined,
    page: Number.isInteger(page) && page > 1 ? page : 1,
    show: PAGE_SIZES.find((size) => size === show) ?? DEFAULT_PAGE_SIZE,
  };
}

/** The address for a state; defaults are left out so each list has one address. */
export function listingHref(basePath: string, state: Partial<ListingState>): string {
  const parts: string[] = [];
  if (state.q) parts.push(`q=${encodeURIComponent(state.q)}`);
  if (state.industry) parts.push(`industry=${state.industry}`);
  if (state.use) parts.push(`use=${state.use}`);
  if (state.letter) parts.push(`letter=${state.letter.toLowerCase()}`);
  if (state.sort && !(state.sort === "az" && !state.q)) parts.push(`sort=${state.sort}`);
  if (state.show && state.show !== DEFAULT_PAGE_SIZE) parts.push(`show=${state.show}`);
  if (state.page && state.page > 1) parts.push(`page=${state.page}`);
  return parts.length ? `${basePath}?${parts.join("&")}` : basePath;
}

export function normalize(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, " ")
    .trim();
}

/** 0 when the row does not match. Names outrank INCI names. */
function score(row: ListingRow, query: string, tokens: string[]): number {
  const name = normalize(row.name);
  const inci = normalize([row.inci ?? "", ...(row.aka ?? [])].join(" "));
  if (name === query) return 1000;
  let total = 0;
  if (name.startsWith(query)) total += 500;
  else if (name.includes(query)) total += 300;
  if (inci === query) total += 280;
  else if (inci.startsWith(query)) total += 200;
  const nameWords = name.split(" ");
  const inciWords = inci.split(" ");
  for (const token of tokens) {
    if (nameWords.some((word) => word.startsWith(token))) total += 60;
    else if (name.includes(token)) total += 30;
    else if (inciWords.some((word) => word.startsWith(token))) total += 20;
    else if (inci.includes(token)) total += 10;
    else return 0; // every word must match somewhere
  }
  return total;
}

/** Whether `word` starts with `token`, allowing `slips` wrong, missing or extra letters. */
function nearlyStartsWith(word: string, token: string, slips: number): boolean {
  // Edit distance between the token and the closest beginning of the word.
  let row = Array.from({ length: word.length + 1 }, (_, i) => i);
  for (let t = 1; t <= token.length; t++) {
    const next = [t];
    for (let w = 1; w <= word.length; w++) {
      next[w] = Math.min(
        row[w]! + 1,
        next[w - 1]! + 1,
        row[w - 1]! + (token[t - 1] === word[w - 1] ? 0 : 1),
      );
    }
    row = next;
  }
  return Math.min(...row) <= slips;
}

/** For searches that match nothing as typed: "niacinimide" still finds niacinamide. */
function misspeltMatches(rows: readonly ListingRow[], tokens: string[]): ListingRow[] {
  if (!tokens.some((token) => token.length >= 4)) return [];
  return rows.filter((row) => {
    const words = normalize([row.name, row.inci ?? "", ...(row.aka ?? [])].join(" ")).split(" ");
    return tokens.every((token) => {
      const slips = token.length >= 8 ? 2 : token.length >= 4 ? 1 : 0;
      return words.some((word) => word[0] === token[0] && nearlyStartsWith(word, token, slips));
    });
  });
}

/** Rows matching a search, best first. Digits and hyphens alone search CAS numbers. */
export function searchRows(rows: readonly ListingRow[], rawQuery: string): ListingRow[] {
  const casQuery = rawQuery.trim().replace(/^cas\s*(no\.?|number)?\s*/i, "");
  if (/^\d[\d-]{2,}$/.test(casQuery)) {
    return rows.filter((row) => row.cas?.includes(casQuery));
  }
  const query = normalize(rawQuery);
  if (!query) return [...rows];
  const tokens = query.split(" ");
  const matches = rows
    .map((row, index) => ({ row, index, score: score(row, query, tokens) }))
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((match) => match.row);
  return matches.length ? matches : misspeltMatches(rows, tokens);
}

/** A choice in one of the filter menus. */
export interface ListingOption {
  id: string;
  label: string;
  count: number;
}

const productTypeId = (use: string) => normalize(use).replace(/[ %]+/g, "-");

/** Every product type in the list, the most common first. */
export function productTypeOptions(rows: readonly ListingRow[]): ListingOption[] {
  const options = new Map<string, ListingOption>();
  for (const row of rows) {
    for (const [id, label] of new Map(row.uses?.map((use) => [productTypeId(use), use]))) {
      const option = options.get(id);
      if (option) option.count += 1;
      else options.set(id, { id, label, count: 1 });
    }
  }
  return [...options.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** Options matching a menu's search box: beginnings first, then beginnings of words, then the rest. */
export function matchOptions(options: readonly ListingOption[], query: string): ListingOption[] {
  const wanted = normalize(query);
  if (!wanted) return [...options];
  const rank = (label: string) => {
    const text = normalize(label);
    if (text.startsWith(wanted)) return 0;
    if (text.includes(` ${wanted}`)) return 1;
    return text.includes(wanted) ? 2 : 3;
  };
  return options
    .map((option) => ({ option, rank: rank(option.label) }))
    .filter((match) => match.rank < 3)
    .sort((a, b) => a.rank - b.rank || b.option.count - a.option.count)
    .map((match) => match.option);
}

const letterOf = (row: ListingRow) => normalize(row.name).charAt(0).toUpperCase();

export interface ListingResult {
  rows: ListingRow[];
  total: number;
  page: number;
  pageCount: number;
  /** Letters that have at least one ingredient under the current search and filters. */
  letters: Set<string>;
}

/**
 * @param rows sorted by name
 * @param order segment ids in display order, for sorting by category
 */
export function applyListing(
  rows: readonly ListingRow[],
  state: ListingState,
  { industryIds, order }: { industryIds: readonly string[]; order: readonly string[] },
): ListingResult {
  const industry = industryIds.indexOf(state.industry);
  const filtered = searchRows(rows, state.q).filter(
    (row) =>
      (!state.industry || row.industries.includes(industry)) &&
      (!state.use || row.uses?.some((use) => productTypeId(use) === state.use)),
  );
  const letters = new Set(filtered.map(letterOf));
  let list = state.letter ? filtered.filter((row) => letterOf(row) === state.letter) : filtered;

  if (state.sort) {
    const position = new Map(rows.map((row, index) => [row.slug, index]));
    const byPosition = (a: ListingRow, b: ListingRow) =>
      position.get(a.slug)! - position.get(b.slug)!;
    list = [...list].sort(
      state.sort === "az"
        ? byPosition
        : state.sort === "za"
          ? (a, b) => byPosition(b, a)
          : (a, b) => order.indexOf(a.category) - order.indexOf(b.category) || byPosition(a, b),
    );
  }

  const pageCount = Math.max(1, Math.ceil(list.length / state.show));
  const page = Math.min(state.page, pageCount);
  return {
    rows: list.slice((page - 1) * state.show, page * state.show),
    total: list.length,
    page,
    pageCount,
    letters,
  };
}

/**
 * The page numbers to offer: the first, the last and those around the current page, never more than
 * seven places. `null` is a gap ("…").
 */
export function pageNumbers(page: number, pageCount: number): (number | null)[] {
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, index) => from + index);
  if (pageCount <= 7) return range(1, pageCount);
  if (page <= 4) return [...range(1, 5), null, pageCount];
  if (page >= pageCount - 3) return [1, null, ...range(pageCount - 4, pageCount)];
  return [1, null, page - 1, page, page + 1, null, pageCount];
}
