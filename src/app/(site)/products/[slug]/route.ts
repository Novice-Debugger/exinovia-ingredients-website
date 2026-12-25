import { getCatalog } from "@/lib/catalog";
import { CATALOGUE_PATH, productHref } from "@/lib/catalog/links";

/**
 * Former ingredient addresses, /products/<slug>: sent permanently to the ingredient's page, or to
 * the catalogue if it is no longer listed.
 */
export async function GET(_request: Request, { params }: RouteContext<"/products/[slug]">) {
  const product = getCatalog().getProduct((await params).slug);
  return new Response(null, {
    status: 308,
    headers: { Location: product ? productHref(product) : CATALOGUE_PATH },
  });
}
