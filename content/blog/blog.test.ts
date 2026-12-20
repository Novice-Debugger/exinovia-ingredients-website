import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { articleCategories, articles } from "./index";

/** Guards the blog content so a typo can't link to a missing ingredient or break the page. */
describe("blog articles", () => {
  const productsDir = join(__dirname, "..", "catalog", "products");
  const catalogSlugs = new Set(
    readdirSync(productsDir)
      .filter((file) => file.endsWith(".json"))
      .flatMap((file) => {
        const data = JSON.parse(readFileSync(join(productsDir, file), "utf8")) as {
          products: { slug: string }[];
        };
        return data.products.map((p) => p.slug);
      }),
  );

  const linkPattern = /\]\(ingredient:([^)]+)\)/g;

  it("has unique article slugs", () => {
    const slugs = articles.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("has an article file for every listed article and vice versa", () => {
    const files = readdirSync(join(__dirname, "articles"))
      .filter((f) => f.endsWith(".ts"))
      .map((f) => f.replace(/\.ts$/, ""))
      .sort();
    expect(articles.map((a) => a.slug).sort()).toEqual(files);
  });

  it.each(articles.map((a) => [a.slug, a] as const))("%s is valid", (_slug, article) => {
    expect(article.excerpt.length).toBeLessThanOrEqual(160);
    expect(Object.keys(articleCategories)).toContain(article.category);
    expect(article.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(article.image).toBe(`/images/blog/${article.slug}.webp`);

    const ids = article.sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);

    const text = [
      article.intro,
      ...article.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]),
    ].join("\n");
    const linked = [...text.matchAll(linkPattern)].map((m) => m[1] ?? "");
    const referenced = [
      ...linked,
      ...article.mentioned,
      ...(article.sourceIngredient ? [article.sourceIngredient] : []),
    ];
    expect(referenced.filter((slug) => !catalogSlugs.has(slug))).toEqual([]);
    expect(text).not.toContain("!");
  });

  it("is ordered newest first", () => {
    const dates = articles.map((a) => a.updated);
    expect([...dates].sort().reverse()).toEqual(dates);
  });
});
