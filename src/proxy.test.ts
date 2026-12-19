import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { getCatalog } from "@/lib/catalog";
import { productHref } from "@/lib/catalog/links";
import { proxy } from "./proxy";

const visit = (path: string) => proxy(new NextRequest(`https://example.test${path}`));
const product = getCatalog().products[0]!;

describe("catalogue addresses", () => {
  it("lets real categories and ingredients through", () => {
    expect(visit(`/ingredients/${product.category}`).status).toBe(200);
    expect(visit(productHref(product)).status).toBe(200);
  });

  it("answers 404 for unknown ones", () => {
    expect(visit("/ingredients/unknown").status).toBe(404);
    expect(visit(`/ingredients/${product.category}/unknown`).status).toBe(404);
  });

  it("redirects an ingredient under the wrong category to its own address", () => {
    const response = visit(`/ingredients/unknown/${product.slug}`);
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe(`https://example.test${productHref(product)}`);
  });
});
