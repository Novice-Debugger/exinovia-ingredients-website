import { Inter, Montserrat } from "next/font/google";

/**
 * Brand typefaces. Montserrat echoes the geometric logo wordmark; Inter keeps body text readable.
 * To change fonts, swap the imports here. CSS uses the --font-heading / --font-body variables.
 */
export const headingFont = Montserrat({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

export const bodyFont = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});
