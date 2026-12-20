import type { CompanyProfile } from "@/lib/content/types";

/**
 * Company details shown across the site (header, footer, contact page, emails, structured data).
 * Edit here; nothing else needs to change. Brand statements live in `content/brand.ts`.
 */
export const company = {
  name: "Exinovia Ingredients",
  shortName: "Exinovia",
  description:
    "Exinovia Ingredients is an ingredient partner in India for natural, functional and specialty ingredients, from 1 kg for feasible ingredients.",
  gstin: "24HIEPS0135R1ZS",
  contact: {
    email: "contact@exinovia.com",
    phone: "+91 99984 29495",
    whatsapp: "919998429495",
  },
  // The site names the country only: no street address or map (owner's content rules).
  location: { country: "India", countryCode: "IN" },
  social: [
    {
      label: "Instagram",
      icon: "instagram",
      href: "https://www.instagram.com/exinoviaingredients/",
    },
    {
      label: "Facebook",
      icon: "facebook",
      href: "https://www.facebook.com/profile.php?id=61597353280895",
    },
    {
      label: "LinkedIn",
      icon: "linkedin",
      href: "https://www.linkedin.com/company/exinovia-ingredients",
    },
  ],
  // Certificates issued 11 Dec 2026 (verify at extremecert.com/certificate-verification). Annual
  // surveillance audits fall due on 10 Dec 2027 and 10 Dec 2028.
  certifications: [
    {
      name: "ISO 9001:2015",
      status: "Certified",
      description: "Quality management system",
      seal: ["ISO", "9001"],
      number: "6202111213Q",
      issuer: "Extreme Certification Solutions",
      validUntil: "2029-12-10",
    },
    {
      name: "WHO-GMP",
      status: "Compliant",
      description: "Good manufacturing practice",
      seal: ["WHO", "GMP"],
      number: "6202111214W",
      issuer: "Extreme Certification Solutions",
      validUntil: "2029-12-10",
    },
  ],
} satisfies CompanyProfile;
