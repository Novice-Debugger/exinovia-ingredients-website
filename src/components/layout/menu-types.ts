/** Serializable navigation data passed from the server header to client menus. */
export interface MenuSegment {
  id: string;
  /** Menu label, e.g. "Cosmetic ingredients". */
  label: string;
  href: string;
  icon: string;
  /** Category photo, shown as a small thumbnail. */
  image: string;
}
