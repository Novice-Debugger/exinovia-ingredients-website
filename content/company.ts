import type { CompanyProfile } from "@/lib/content/types";

/**
 * Company details shown across the site (header, footer, contact page, emails, structured data).
 * Edit here; nothing else needs to change.
 */
export const company = {
  name: "Exinovia Ingredients",
  shortName: "Exinovia",
  wordmark: { primary: "EXINOVIA", secondary: "INGREDIENTS" },
  tagline: "Cosmetic raw materials in any quantity",
  description:
    "Exinovia Ingredients supplies cosmetic raw materials (essential oils, carrier oils, butters, herbal extracts, actives and formulation chemicals) in any quantity, from small trial packs to bulk orders.",
  contact: {
    email: "contact@exinovia.com",
    phone: "+91 63594 29294",
    whatsapp: "916359429294",
  },
  address: {
    lines: ["105, Privilege Avenue", "Opp. Isha Hospital, Sarabhai Campus, Genda Circle"],
    city: "Vadodara",
    region: "Gujarat",
    postalCode: "390007",
    country: "India",
    countryCode: "IN",
  },
  mapEmbedUrl:
    "https://www.google.com/maps?q=Privilege+Avenue,+Genda+Circle,+Vadodara,+Gujarat+390007&output=embed",
  registration: { gstin: null, cin: null },
  businessHours: null,
  responseTime: "within one business day",
  social: [],
} satisfies CompanyProfile;
