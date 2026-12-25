import { brand } from "@content/brand";
import { company } from "@content/company";
import type { Metadata, Viewport } from "next";
import { ScrollMotion } from "@/components/layout/scroll-motion";
import { siteConfig } from "@/config/site";
import { fontVariables } from "@/styles/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: `${company.name} | ${brand.tagline.text}`, template: `%s | ${company.name}` },
  description: company.description,
  applicationName: company.name,
  openGraph: { siteName: company.name, locale: siteConfig.locale, type: "website" },
  // Until the founder authorises public release (Blueprint gate RG07), keep the site out of search.
  robots: siteConfig.allowIndexing ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#224587",
};

// Switches the scroll motion on before the first paint, so blocks start hidden rather than
// flashing in and then hiding. Skipped for visitors who ask for reduced motion.
const MOTION_SCRIPT =
  "if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.setAttribute('data-motion','')";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        {children}
        <ScrollMotion />
      </body>
    </html>
  );
}
