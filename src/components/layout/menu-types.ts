/** Serializable navigation data passed from the server header to client menus. */
export interface MenuCategory {
  slug: string;
  name: string;
  productCount: number;
}

export interface MenuSegment {
  id: string;
  name: string;
  href: string;
  icon: string;
  categories: MenuCategory[];
}
