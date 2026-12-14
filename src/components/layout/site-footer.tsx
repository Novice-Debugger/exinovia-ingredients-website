import { brand } from "@content/brand";
import { company } from "@content/company";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";
import { footerNavigation } from "@/config/navigation";
import { getCatalog } from "@/lib/catalog";
import { segmentHref } from "@/lib/catalog/links";
import { telLink, whatsappLink } from "@/lib/utils";

async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter() {
  const catalog = getCatalog();
  const { contact, address, registration, businessHours } = company;

  return (
    <footer className="mt-24 bg-primary bg-molecule-pattern text-primary-foreground/75">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2">
          <Logo tone="inverse" />
          <p className="mt-5 font-display text-lg font-semibold tracking-tight text-white">
            {brand.tagline.text}
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed">{company.description}</p>
          <ul className="mt-6 space-y-2.5 text-sm">
            <li>
              <a
                href={telLink(contact.phone)}
                className="inline-flex items-center gap-2 hover:text-white"
              >
                <Phone className="size-4 text-accent" aria-hidden="true" /> {contact.phone}
              </a>
            </li>
            {contact.whatsapp && (
              <li>
                <a
                  href={whatsappLink(contact.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-white"
                >
                  <MessageCircle className="size-4 text-accent" aria-hidden="true" /> WhatsApp
                  Business
                </a>
              </li>
            )}
            <li>
              <a
                href={`mailto:${contact.email}`}
                className="inline-flex items-center gap-2 hover:text-white"
              >
                <Mail className="size-4 text-accent" aria-hidden="true" /> {contact.email}
              </a>
            </li>
            <li className="flex gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
              <address className="not-italic">
                {[
                  ...address.lines,
                  `${address.city}, ${address.region} ${address.postalCode}`,
                  address.country,
                ].join(", ")}
              </address>
            </li>
            {businessHours && (
              <li className="flex gap-2">
                <Clock className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                {businessHours}
              </li>
            )}
          </ul>
        </div>

        <nav aria-label="Ingredient portfolio">
          <p className="mb-3 text-sm font-semibold text-white">Ingredient portfolio</p>
          <ul className="space-y-2 text-sm">
            {catalog.segments.map((segment) => (
              <li key={segment.id}>
                <Link href={segmentHref(segment)} className="hover:text-white">
                  {segment.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {footerNavigation.map((section) => (
          <nav key={section.title} aria-label={section.title}>
            <p className="mb-3 text-sm font-semibold text-white">{section.title}</p>
            <ul className="space-y-2 text-sm">
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {company.name}. All rights reserved.
          </p>
          <p className="flex flex-wrap gap-x-4">
            {registration.gstin && <span>GSTIN: {registration.gstin}</span>}
            {registration.cin && <span>CIN: {registration.cin}</span>}
            <span>{brand.essence.statement}</span>
          </p>
        </Container>
      </div>
    </footer>
  );
}
