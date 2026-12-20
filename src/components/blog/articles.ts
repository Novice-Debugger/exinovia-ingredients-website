import { articleCategories, articles, type Article, type ArticleCategory } from "@content/blog";
import { getCatalog, type Product } from "@/lib/catalog";

export const BLOG_PATH = "/blogs";
/** Articles in the "Latest articles" list before "Load more", and how many each click adds. */
export const PAGE_SIZE = 6;

export const articleHref = (article: { slug: string }) => `${BLOG_PATH}/${article.slug}`;

export const categoryLabel = (category: ArticleCategory) => articleCategories[category];

export const categoryIds = Object.keys(articleCategories) as ArticleCategory[];

const isCategory = (value: string): value is ArticleCategory => value in articleCategories;

export function getArticle(slug: string): Article | undefined {
  return articles.find((article) => article.slug === slug);
}

/** "15 Dec 2026" */
export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

/** Catalogue ingredients an article is about or mentions, in order, without repeats. */
export function articleIngredients(article: Article): string[] {
  return [
    ...new Set([
      ...(article.sourceIngredient ? [article.sourceIngredient] : []),
      ...article.mentioned,
    ]),
  ];
}

/** "Articles by ingredient": every catalogue ingredient articles mention, most-covered first. */
export function ingredientIndex(): { product: Product; count: number }[] {
  const catalog = getCatalog();
  const counts = new Map<string, number>();
  for (const article of articles) {
    for (const slug of articleIngredients(article)) counts.set(slug, (counts.get(slug) ?? 0) + 1);
  }
  return [...counts]
    .flatMap(([slug, count]) => {
      const product = catalog.getProduct(slug);
      return product ? [{ product, count }] : [];
    })
    .sort((a, b) => b.count - a.count || a.product.name.localeCompare(b.product.name));
}

export interface HubState {
  category?: ArticleCategory;
  /** Catalogue slug of an ingredient. */
  ingredient?: string;
  q: string;
  /** How many of the latest articles to show. */
  show: number;
}

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

/** Reads the hub's address. Unknown values are ignored rather than shown as an empty list. */
export function parseHubState(params: SearchParams): HubState {
  const category = first(params.category);
  const ingredient = first(params.ingredient);
  const show = Number.parseInt(first(params.show), 10);
  return {
    category: isCategory(category) ? category : undefined,
    ingredient: ingredient && getCatalog().getProduct(ingredient) ? ingredient : undefined,
    q: first(params.q).slice(0, 100),
    show:
      Number.isFinite(show) && show > PAGE_SIZE
        ? Math.min(Math.ceil(show / PAGE_SIZE) * PAGE_SIZE, 120)
        : PAGE_SIZE,
  };
}

export const isFiltered = (state: HubState) =>
  Boolean(state.category || state.ingredient || state.q);

export function hubHref(state: Partial<HubState>) {
  const params = new URLSearchParams();
  if (state.category) params.set("category", state.category);
  if (state.ingredient) params.set("ingredient", state.ingredient);
  if (state.q) params.set("q", state.q);
  if (state.show && state.show > PAGE_SIZE) params.set("show", String(state.show));
  const query = params.toString();
  return query ? `${BLOG_PATH}?${query}` : BLOG_PATH;
}

const normalise = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Words searched for an article: title, summary, topic, category and the ingredients it covers. */
function searchText(article: Article) {
  const catalog = getCatalog();
  const ingredients = articleIngredients(article).flatMap((slug) => {
    const product = catalog.getProduct(slug);
    return product ? [product.name, product.inci ?? "", ...(product.aka ?? [])] : [];
  });
  return normalise(
    [
      article.title,
      article.excerpt,
      article.topic,
      categoryLabel(article.category),
      ...article.sections.map((section) => section.heading),
      ...ingredients,
    ].join(" "),
  );
}

export function filterArticles(state: HubState): Article[] {
  const words = normalise(state.q).split(" ").filter(Boolean);
  return articles.filter(
    (article) =>
      (!state.category || article.category === state.category) &&
      (!state.ingredient || articleIngredients(article).includes(state.ingredient)) &&
      (words.length === 0 || words.every((word) => searchText(article).includes(word))),
  );
}

/** Up to three other articles: shared ingredients count most, then the same category. */
export function relatedArticles(article: Article, limit = 3): Article[] {
  const own = new Set(articleIngredients(article));
  return articles
    .filter((other) => other.slug !== article.slug)
    .map((other, index) => ({
      other,
      index,
      score:
        articleIngredients(other).filter((slug) => own.has(slug)).length * 2 +
        (other.category === article.category ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(({ other }) => other);
}
