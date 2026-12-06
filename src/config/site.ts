/**
 * Site-level technical settings. Business details live in `content/company.ts`.
 */
export const siteConfig = {
  /** Public base URL. Set NEXT_PUBLIC_SITE_URL per environment (e.g. https://www.exinovia.com). */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
  locale: "en_IN",
  features: {
    /** Floating WhatsApp button (needs `company.contact.whatsapp`). */
    whatsappButton: true,
  },
} as const;
