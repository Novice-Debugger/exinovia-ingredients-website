import { getCatalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import type { MenuSegment } from "./menu-types";

/** Navigation tree of segments → categories, shared by the desktop and mobile menus. */
export function buildMenu(): MenuSegment[] {
  const catalog = getCatalog();
  return catalog.segments.map((segment) => ({
    id: segment.id,
    name: segment.name,
    href: segmentHref(catalog, segment),
    icon: segment.icon,
    categories: catalog
      .getCategoriesInSegment(segment.id)
      .map(({ slug, name, productCount }) => ({ slug, name, productCount })),
  }));
}
