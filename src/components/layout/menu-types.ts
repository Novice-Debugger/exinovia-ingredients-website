/** Serializable navigation data passed from the server header to client menus. */
export interface MenuSegment {
  id: string;
  name: string;
  href: string;
  icon: string;
  headline: string;
  accent: string;
  productCount: number;
}
