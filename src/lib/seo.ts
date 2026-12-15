import { brand } from "@content/brand";
import { company } from "@content/company";
import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

/** Consistent per-page metadata: title, description, canonical URL and Open Graph. */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title?: string;
  description: string;
  path: string;
}): Metadata {
  return {
    // An explicit `title: undefined` would erase the layout's default title, so omit the key.
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      title: title ?? company.name,
      description,
      url: path,
      siteName: company.name,
      locale: siteConfig.locale,
      type: "website",
    },
  };
}

export function organizationJsonLd() {
  const { address, contact, registration } = company;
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
    ...(registration.gstin ? { taxID: registration.gstin } : {}),
    ...(company.social.length > 0 ? { sameAs: company.social.map((profile) => profile.href) } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: address.lines.join(", "),
      addressLocality: address.city,
      addressRegion: address.region,
      postalCode: address.postalCode,
      addressCountry: address.countryCode,
    },
  };
}
