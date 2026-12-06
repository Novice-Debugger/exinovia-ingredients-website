import { company } from "@content/company";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ContactForm } from "@/components/forms/contact-form";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { pageMetadata } from "@/lib/seo";
import { telLink, whatsappLink } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "Contact us",
  description: `Call, WhatsApp or email ${company.name}, or visit us in ${company.address.city}.`,
  path: "/contact",
});

function ContactItem({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        {icon}
      </span>
      <div>
        <p className="text-xs font-semibold tracking-wide text-ink-subtle uppercase">{label}</p>
        <div className="mt-1 text-ink">{children}</div>
      </div>
    </li>
  );
}

export default function ContactPage() {
  const { contact, address, businessHours, mapEmbedUrl } = company;
  return (
    <>
      <PageHeader
        title="Contact us"
        description={`Questions about an ingredient, grade or bulk order? Reach us however suits you. We reply ${company.responseTime}.`}
        breadcrumbs={[{ label: "Contact", href: "/contact" }]}
      />
      <Container className="grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <ul className="space-y-6">
            <ContactItem icon={<Phone className="size-5" aria-hidden="true" />} label="Phone">
              <a href={telLink(contact.phone)} className="font-semibold hover:text-primary">
                {contact.phone}
              </a>
            </ContactItem>
            {contact.whatsapp && (
              <ContactItem
                icon={<MessageCircle className="size-5" aria-hidden="true" />}
                label="WhatsApp"
              >
                <a
                  href={whatsappLink(contact.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold hover:text-primary"
                >
                  Chat with us
                </a>
              </ContactItem>
            )}
            <ContactItem icon={<Mail className="size-5" aria-hidden="true" />} label="Email">
              <a href={`mailto:${contact.email}`} className="font-semibold hover:text-primary">
                {contact.email}
              </a>
            </ContactItem>
            <ContactItem icon={<MapPin className="size-5" aria-hidden="true" />} label="Address">
              <address className="not-italic">
                {address.lines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
                {address.city}, {address.region} {address.postalCode}, {address.country}
              </address>
            </ContactItem>
            {businessHours && (
              <ContactItem icon={<Clock className="size-5" aria-hidden="true" />} label="Hours">
                {businessHours}
              </ContactItem>
            )}
          </ul>
          {mapEmbedUrl && (
            <iframe
              title={`Map showing ${company.name}`}
              src={mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="mt-10 aspect-[4/3] w-full rounded-card border border-line"
            />
          )}
        </div>
        <div className="self-start rounded-card border border-line p-6 shadow-card sm:p-8">
          <h2 className="text-xl font-bold text-ink">Send us a message</h2>
          <p className="mt-1 mb-6 text-sm text-ink-muted">
            For prices, use the quote list instead. It lets you list products and quantities.
          </p>
          <ContactForm />
        </div>
      </Container>
    </>
  );
}
