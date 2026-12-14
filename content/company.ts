import type { CompanyProfile } from "@/lib/content/types";

/**
 * Company details shown across the site (header, footer, contact page, emails, structured data).
 * Edit here; nothing else needs to change. Brand statements live in `content/brand.ts`.
 */
export const company = {
  name: "Exinovia Ingredients",
  shortName: "Exinovia",
  // One-line business description (Brand Foundation v1.0, component 02, option D), without
  // "customised packaging", which is not offered.
  description:
    "Exinovia Ingredients is a requirement-driven manufacturer and supplier of natural, functional and specialty ingredients, offering flexible quantities and custom ingredient sourcing.",
  contact: {
    email: "contact@exinovia.com",
    phone: "+91 99984 29495",
    whatsapp: "919998429495",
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
  registration: { gstin: "24HIEPS0135R1ZS", cin: null },
  businessHours: "Mon–Sat, 10 am – 6 pm IST",
  social: [],
} satisfies CompanyProfile;
