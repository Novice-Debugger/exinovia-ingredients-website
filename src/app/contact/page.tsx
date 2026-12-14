import { brand } from "@content/brand";
import { company } from "@content/company";
import { pageContent } from "@content/pages/pages";
import { CircleCheck, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { EnquiryForm } from "@/components/enquiry/enquiry-form";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { pageMetadata } from "@/lib/seo";
import { telLink, whatsappLink } from "@/lib/utils";

const copy = pageContent.contact;

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description: `Connect with ${company.name} in ${company.address.city} by phone, WhatsApp Business or email to discuss your ingredient requirements.`,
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
  const { contact, address, businessHours, mapEmbedUrl, registration } = company;
  return (
    <>
      <PageHeader
        title={copy.title}
        description={copy.description}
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
                label="WhatsApp Business"
              >
                <a
                  href={whatsappLink(contact.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold hover:text-primary"
                >
                  Message us on WhatsApp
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
              {registration.gstin && (
                <p className="mt-2 text-sm text-ink-muted">GSTIN: {registration.gstin}</p>
              )}
            </ContactItem>
            {businessHours && (
              <ContactItem icon={<Clock className="size-5" aria-hidden="true" />} label="Hours">
                {businessHours}
              </ContactItem>
            )}
          </ul>

          <div className="mt-10 rounded-card bg-surface p-6">
            <p className="text-sm font-semibold text-ink">{copy.checklistTitle}</p>
            <ul className="mt-3 space-y-2">
              {brand.enquiryChecklist.map((item) => (
                <li key={item} className="flex gap-2 text-sm text-ink-muted">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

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
          <h2 className="text-xl font-bold text-ink">{copy.formTitle}</h2>
          <p className="mt-1 mb-6 text-sm text-ink-muted">{copy.formIntro}</p>
          <EnquiryForm kind="contact" />
        </div>
      </Container>
    </>
  );
}
