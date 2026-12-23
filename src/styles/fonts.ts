import { Fraunces, Red_Hat_Display, Red_Hat_Mono, Red_Hat_Text } from "next/font/google";

/**
 * Website typefaces (Website Blueprint WS06). To change fonts, swap the imports here; CSS uses the
 * --font-heading / --font-body / --font-technical / --font-editorial variables.
 */
export const headingFont = Red_Hat_Display({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

export const bodyFont = Red_Hat_Text({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

/** Selective technical identifiers (references, INCI/CAS). */
export const technicalFont = Red_Hat_Mono({
  subsets: ["latin"],
  variable: "--font-technical",
  display: "swap",
  // Small labels only: not worth competing with the page's main fonts for early bandwidth.
  preload: false,
});

/**
 * Editorial accent: Fraunces italic, Light (300) for the tagline and section headings, Regular (400)
 * for the home bands' accents and step numbers, SemiBold (600) on older pages. Never for
 * navigation, specifications or forms.
 */
export const editorialFont = Fraunces({
  subsets: ["latin"],
  style: ["italic"],
  weight: ["300", "400", "600"],
  variable: "--font-editorial",
  display: "swap",
  preload: false,
});

export const fontVariables = [headingFont, bodyFont, technicalFont, editorialFont]
  .map((font) => font.variable)
  .join(" ");
