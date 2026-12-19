import { brand } from "@content/brand";
import { company } from "@content/company";
import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

/** Consistent per-page metadata: title, description, canonical URL and Open Graph. */
export function pageMetadata({
  title,
  absoluteTitle,
  description,
  path,
}: {
  /** Page name; the layout adds "| Exinovia Ingredients". */
  title?: string;
  /** Complete title, used exactly as written. */
  absoluteTitle?: string;
  description: string;
  path: string;
}): Metadata {
  return {
    // An explicit `title: undefined` would erase the layout's default title, so omit the key.
    ...(absoluteTitle ? { title: { absolute: absoluteTitle } } : title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      title: absoluteTitle ?? title ?? company.name,
      description,
      url: path,
      siteName: company.name,
      locale: siteConfig.locale,
      type: "website",
    },
  };
}

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export function organizationJsonLd() {
  const { location, contact } = company;
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: company.name,
    url: siteConfig.url,
    logo: `${siteConfig.url}/brand/logo-mark.svg`,
    description: company.description,
    slogan: brand.tagline.text,
    email: contact.email,
    telephone: contact.phone,
    founder: { "@type": "Person", name: "Aatam Shah" },
    areaServed: location.countryCode,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      telephone: contact.phone,
      email: contact.email,
      areaServed: location.countryCode,
    },
    hasCertification: company.certifications.map((certification) => ({
      "@type": "Certification",
      name: certification.name,
      description: certification.description,
    })),
    ...(company.social.length > 0 ? { sameAs: company.social.map((profile) => profile.href) } : {}),
    address: { "@type": "PostalAddress", addressCountry: location.countryCode },
  };
}
