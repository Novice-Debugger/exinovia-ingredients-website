import { catalogSource } from "@content/catalog";
import { createCatalog, type Catalog } from "./catalog";

export type { Catalog, Category, Product, PublicAttribute, Segment } from "./catalog";
export type { AttributeDefinition, AttributeDefinitions } from "./schema";

let cached: Catalog | undefined;

/**
 * The single entry point for reading catalog data on the server.
 *
 * Data currently comes from JSON files in `content/catalog`. To move to a CMS or database later,
 * build the same `Catalog` interface from that source here; pages and APIs won't need to change.
 */
export function getCatalog(): Catalog {
  cached ??= createCatalog(catalogSource);
  return cached;
}
