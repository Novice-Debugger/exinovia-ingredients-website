/**
 * Exinovia line icons from the founder's brand icon set (24 px grid, 1.5 px stroke, round caps and
 * joins). Each entry is the icon's path data; colour comes from `currentColor`. To add another icon
 * from the set, copy the `d` attribute of its `<path>` here under a kebab-case name. The site
 * design (2026) draws them at 1.6 px; pass `strokeWidth` to `<Icon>` where it differs.
 */
export const brandIconPaths: Record<string, string> = {
  cosmetics: "M6 4.5h12v3.5H6zM5 8h14v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM8.5 13.5h7",
  "essential-oils":
    "M10 2.5h4v2.5h-4zM9 5h6v3H9zM7 8h10l1 3v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-8zM12 12.5c1.2 1.4 1.8 2.3 1.8 3.1a1.8 1.8 0 0 1-3.6 0c0-.8.6-1.7 1.8-3.1z",
  "herbal-extracts": "M5 19C5 10 11 4 20 4c0 9-6 15-15 15zM5 19L15 9",
  nutraceuticals:
    "M4.17 14.17L14.17 4.17a4 4 0 0 1 5.66 5.66L9.83 19.83a4 4 0 0 1-5.66-5.66zM9.17 9.17l5.66 5.66",
  vitamins: "M3.5 12a8.5 8.5 0 1 0 17.0 0a8.5 8.5 0 1 0 -17.0 0M8.8 9l3.2 6.5L15.2 9",
  minerals: "M12 3l7.5 5L12 21 4.5 8zM4.5 8h15M9 8l3 13 3-13M9 8l3-5 3 5",
  fragrance:
    "M10 3h4v3.5h-4zM14 4.5h3.5M6 9.5a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3V18a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3zM9 14h6",
  wellness:
    "M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20zM9 12h1.8l1.2-2 1.5 4 1.2-2H15",
  supplements: "M8 3h8v3H8zM7 6h10v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM7 10.5h10M7 16h10",
  quotation:
    "M6 3h8l4 4v14H6zM14 3v4h4M9.5 11h5M9.5 13.3h5M11.3 11c1.7 0 2.5.6 2.5 1.7s-.9 2-2.5 2H10l3.6 3.8",
  documents: "M6 3h8l4 4v14H6zM14 3v4h4M9 14l2 2 4-4",
  sample: "M9.5 3h5M10.5 3v14.5a1.5 1.5 0 0 0 3 0V3M10.5 10.5h3",
  "custom-quantity":
    "M5 4h11v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM16 7.5h2.5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H16M5 9h3M5 13h4.5M5 17h3",
  "custom-sourcing": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M15.5 8.5l-2 5-5 2 2-5z",
  consolidation: "M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5",
  "scale-up": "M4 20v-4M9 20v-7M14 20v-10M19 20V4M3 21h18",
  requirement:
    "M9 3.5h6v3H9zM7 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-1M8.5 11h7M8.5 14.5h7M8.5 18h4",
  // Industries
  "personal-care":
    "M10 3h4.5M12 3v3M9 6h6v3H9zM8 9h8a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zM10 14.5h4",
  "food-beverage": "M7 3h10l-1.6 16.4a2 2 0 0 1-2 1.6h-2.8a2 2 0 0 1-2-1.6L7 3M7.6 9h8.8",
  "animal-nutrition":
    "M12 13c-3 0-5 2.6-5 4.6 0 1.5 1.2 2.4 2.7 2.4 1 0 1.5-.5 2.3-.5s1.3.5 2.3.5c1.5 0 2.7-.9 2.7-2.4 0-2-2-4.6-5-4.6M4.5 10.5a1.5 2 0 1 0 3 0a1.5 2 0 1 0-3 0M16.5 10.5a1.5 2 0 1 0 3 0a1.5 2 0 1 0-3 0M8 6a1.5 2 0 1 0 3 0a1.5 2 0 1 0-3 0M13 6a1.5 2 0 1 0 3 0a1.5 2 0 1 0-3 0",
  "home-care": "M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5",
  // Industries on the home page (site design 2026; leaf, cup and paw reuse the icons above)
  "industry-cosmetics": "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
  "industry-nutraceuticals":
    "M18.39 12.41L10.2 18.15A4 4 0 0 1 5.61 11.59L13.8 5.86A4 4 0 0 1 18.39 12.41zM9.5 8.5l5 7",
  "industry-pharmaceuticals": "M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M6.5 17.5L17.5 6.5",
  "industry-home-care": "M3 11l9-7 9 7M5 10v10h14V10",
  "industry-aromatherapy": "M10 3h4v4l2 2v12H8V9l2-2zM8 13h8",
  // Interface
  grid: "M5.5 4h3.5a1.5 1.5 0 0 1 1.5 1.5v3.5a1.5 1.5 0 0 1-1.5 1.5h-3.5a1.5 1.5 0 0 1-1.5-1.5v-3.5a1.5 1.5 0 0 1 1.5-1.5zM15 4h3.5a1.5 1.5 0 0 1 1.5 1.5v3.5a1.5 1.5 0 0 1-1.5 1.5h-3.5a1.5 1.5 0 0 1-1.5-1.5v-3.5a1.5 1.5 0 0 1 1.5-1.5zM5.5 13.5h3.5a1.5 1.5 0 0 1 1.5 1.5v3.5a1.5 1.5 0 0 1-1.5 1.5h-3.5a1.5 1.5 0 0 1-1.5-1.5v-3.5a1.5 1.5 0 0 1 1.5-1.5zM15 13.5h3.5a1.5 1.5 0 0 1 1.5 1.5v3.5a1.5 1.5 0 0 1-1.5 1.5h-3.5a1.5 1.5 0 0 1-1.5-1.5v-3.5a1.5 1.5 0 0 1 1.5-1.5z",
  "arrow-right": "M4 12h16M14 6l6 6-6 6",
  "chevron-down": "M6 9l6 6 6-6",
  "chevron-right": "M9 6l6 6-6 6",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
  specification:
    "M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M14 3v5h5M9 13h6M9 17h6",
  menu: "M4 7h16M4 12h16M4 17h10",
  filter: "M4 5h16l-6 7.5V19l-4 2v-8.5z",
  search: "M4.5 11a6.5 6.5 0 1 0 13.0 0a6.5 6.5 0 1 0 -13.0 0M20 20l-4.4-4.4",
  chat: "M4 5h16v11H9.5L4 20zM8 9.5h8M8 12.5h5",
  // Hero marker (phones and tablets)
  "cosmetic-items":
    "M6 9.5h5v10.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zM7.3 6.5h2.4v3H7.3zM8.5 6.5V4.5h3M13 14.5h7.5v4.5a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2zM12.5 12h8.5v2.5h-8.5z",
  refresh: "M20 11a8 8 0 0 0-14.6-4.6M4 13a8 8 0 0 0 14.6 4.6M5.4 2.8v3.6H9M18.6 21.2v-3.6H15",
  "map-pin":
    "M12 21s-6.5-6.2-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21zM9.7 9.5a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0 -4.6 0",
  phone:
    "M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  mail: "M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5zM3.5 6l8.5 7 8.5-7",
  globe:
    "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3.5 9h17M3.5 15h17M12 3c2.5 2.6 3.6 5.6 3.6 9s-1.1 6.4-3.6 9c-2.5-2.6-3.6-5.6-3.6-9s1.1-6.4 3.6-9",
  weight: "M9 7.5a3 3 0 1 1 6 0M5.5 8h13l1.8 12H3.7z",
  instagram:
    "M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3M12 8.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2M17.2 6.8h.01",
  facebook:
    "M14.5 3H17v3.6h-2.2a1 1 0 0 0-1 1V10H17l-.5 3.6h-2.7V21h-3.7v-7.4H8V10h2.1V7.2A4.2 4.2 0 0 1 14.5 3",
  linkedin:
    "M4 9.5h3.4V20H4zM5.7 3.8a1.9 1.9 0 1 0 0 3.8a1.9 1.9 0 1 0 0-3.8M10 9.5h3.2v1.5c.6-1 1.8-1.8 3.6-1.8 2.9 0 3.9 1.9 3.9 4.9V20h-3.4v-5.4c0-1.5-.4-2.5-1.8-2.5-1.5 0-2.1 1-2.1 2.5V20H10z",
  // About: "Our approach"
  "quality-check":
    "M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0M20 20l-4.9-4.9M10.5 7.3c1 1.2 1.6 2 1.6 2.8a1.6 1.6 0 0 1-3.2 0c0-.8.6-1.6 1.6-2.8z",
  partnership:
    "M6 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M3.5 20a5.5 5.5 0 0 1 11 0M14 9a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M16 14.3a5 5 0 0 1 4.5 5.7",
};
