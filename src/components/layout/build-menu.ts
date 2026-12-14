import { getCatalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import type { MenuSegment } from "./menu-types";

/** The six portfolio categories, shared by the desktop and mobile menus. */
export function buildMenu(): MenuSegment[] {
  return getCatalog().segments.map((segment) => ({
    id: segment.id,
    name: segment.name,
    href: segmentHref(segment),
    icon: segment.icon,
    headline: segment.headline,
    accent: segment.accent,
    productCount: segment.productCount,
  }));
}
