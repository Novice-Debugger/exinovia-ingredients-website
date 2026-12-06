/** Serializable navigation data passed from the server header to client menus. */
export interface MenuCategory {
  slug: string;
  name: string;
  icon: string;
  productCount: number;
}

export interface MenuGroup {
  id: string;
  name: string;
  categories: MenuCategory[];
}
