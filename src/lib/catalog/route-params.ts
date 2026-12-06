import { notFound } from "next/navigation";
import { getCatalog } from "./index";

/**
 * Resolve a route's `params` promise to a catalog entity (or 404).
 *
 * Pages pass the *unawaited* `params` promise to the components that need it, and each awaits it
 * inside its own <Suspense> boundary. That keeps the rest of the page in Next.js's shared App
 * Shell, so client-side navigations paint instantly (see Next.js "instant navigation").
 */
type SlugParams = Promise<{ slug: string }>;

export async function resolveCategory(params: SlugParams) {
  const { slug } = await params;
  const category = getCatalog().getCategory(slug);
  if (!category) notFound();
  return category;
}

export async function resolveProduct(params: SlugParams) {
  const { slug } = await params;
  const product = getCatalog().getProduct(slug);
  if (!product) notFound();
  return product;
}
