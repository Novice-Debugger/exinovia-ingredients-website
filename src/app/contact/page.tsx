import { company } from "@content/company";
import { contactPage as copy } from "@content/pages/enquiry-contact";
import { pageContent } from "@content/pages/pages";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import { ContactForm } from "@/components/enquiry/contact-form";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import { enquiryLink } from "@/config/navigation";
import { pageMetadata } from "@/lib/seo";
import { cn, telLink, whatsappLink } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  absoluteTitle: pageContent.contact.seoTitle,
  description: `Connect with ${company.name} by phone, WhatsApp Business or email to discuss your ingredient requirements.`,
  path: "/contact",
});

export default function ContactPage() {
  const { contact } = company;
  return (
    <>
      {/* The navy band ends part-way down the three cards from `md`, behind them on phones. */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 bottom-0 mx-0 overflow-hidden rounded-b-[28px] bg-navy-panel sm:mx-8 md:bottom-20 md:bg-[linear-gradient(180deg,#204b8a_0%,#1c5f98_52%,#21a8c1_100%)] lg:bottom-14 lg:rounded-b-[40px]"
        >
          <Topo name="catalogue-band" mobile="catalogue-band-mobile" className="md:hidden" />
        </div>
        <Container
          size="wide"
          className="on-navy relative pt-5 pb-7 text-white md:pb-0 lg:pt-[26px]"
        >
          <div className="sm:px-6 lg:px-2">
            <Breadcrumbs tone="dark" items={[{ label: copy.breadcrumb, href: "/contact" }]} />
            <p className="mt-5 flex items-center gap-2.5 text-xs font-bold tracking-[0.16em] text-cyan-light uppercase lg:mt-[30px]">
              <span aria-hidden="true" className="h-0.5 w-6 bg-cyan-light" />
              {copy.eyebrow}
            </p>
            <h1 className="mt-2.5 text-[34px] leading-[1.08] font-bold tracking-[-0.02em] text-white md:mt-4 md:text-[44px] lg:text-[54px]">
              {copy.title}{" "}
              <span className="font-accent font-light tracking-normal text-cyan-light italic">
                {copy.titleAccent}
              </span>
            </h1>
            <p className="mt-3 max-w-[640px] text-base leading-[1.6] text-white/85 md:mt-4 lg:text-lg">
              {copy.intro}
            </p>
          </div>
          <ul className="on-white mt-6 grid gap-2.5 md:mt-8 md:grid-cols-3 md:gap-3 lg:mt-10 lg:gap-4">
            <ContactCard
              href={telLink(contact.phone)}
              icon="phone"
              label={copy.cards.call.label}
              title={contact.phone}
              note={copy.cards.call.note}
            />
            <ContactCard
              href={`mailto:${contact.email}`}
              icon="mail"
              label={copy.cards.email.label}
              title={contact.email}
              note={copy.cards.email.note}
            />
            <ContactCard
              href={enquiryLink.href}
              icon="quotation"
              label={copy.cards.enquiry.label}
              title={copy.cards.enquiry.title}
              note={copy.cards.enquiry.note}
              highlight
            />
          </ul>
        </Container>
      </div>

      <Container
        size="wide"
        className="grid items-start gap-6 pt-7 md:gap-7 md:pt-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-8 lg:pt-14"
      >
        <ContactForm />
        <BusinessDetails />
      </Container>

      <Container size="wide" className="pt-9 pb-4 md:pt-12 lg:pt-14">
        <section aria-labelledby="quick-answers">
          <h2 id="quick-answers" className="text-[22px] font-bold text-primary">
            {copy.quickAnswers.title}
          </h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {copy.quickAnswers.items.map((item) => (
              <li key={item.question}>
                <Link
                  href={item.href}
                  className="flex h-full gap-3 rounded-[18px] border border-line bg-canvas p-[18px] transition-colors hover:border-cyan-edge"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ice text-teal">
                    <Icon name="check" strokeWidth={2.2} className="size-3.5" />
                  </span>
                  <span>
                    <span className="block font-display text-[15.5px] font-bold text-primary">
                      {item.question}
                    </span>
                    <span className="text-sm leading-normal text-ink-muted">{item.answer}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </>
  );
}

/** Call, email and "Send an enquiry": side by side from `md`, rows with an arrow on phones. */
function ContactCard({
  href,
  icon,
  label,
  title,
  note,
  highlight = false,
}: {
  href: string;
  icon: string;
  label: string;
  title: string;
  note: string;
  highlight?: boolean;
}) {
  return (
    <li>
      <a
        href={href}
        className={cn(
          "group flex h-full items-center gap-4 rounded-[18px] border p-4 shadow-[0_24px_44px_-34px_rgb(12_30_60/0.6)] transition-transform hover:-translate-y-0.5 md:flex-col md:items-stretch md:gap-0 md:rounded-[22px] md:p-5 lg:p-[26px]",
          highlight
            ? "border-line bg-canvas md:border-primary md:bg-primary"
            : "border-line bg-canvas",
        )}
      >
        <span
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-[14px] md:size-[52px] md:rounded-2xl",
            highlight ? "bg-ice md:bg-white/15" : "bg-ice",
          )}
        >
          <Icon
            name={icon}
            className={cn("size-[22px]", highlight ? "text-primary md:text-white" : "text-primary")}
          />
        </span>
        <span className="min-w-0 flex-1 md:mt-[18px]">
          <span
            className={cn(
              "block text-sm font-semibold",
              highlight ? "text-teal-text md:text-cyan-light" : "text-ink-subtle",
            )}
          >
            {label}
          </span>
          <span
            className={cn(
              "block font-display text-lg leading-snug font-bold break-words md:text-[17px] lg:text-xl xl:text-[22px]",
              highlight ? "text-primary md:text-white" : "text-primary",
            )}
          >
            {title}
          </span>
        </span>
        <span
          className={cn(
            "flex items-center justify-between gap-3 text-sm font-medium md:mt-3.5",
            highlight ? "md:text-white/85" : "text-ink-muted",
          )}
        >
          <span className="max-md:sr-only">{note}</span>
          <Icon
            name="arrow-right"
            strokeWidth={2}
            className={cn(
              "size-4 shrink-0 transition-transform group-hover:translate-x-0.5",
              highlight ? "text-teal md:text-white" : "text-teal",
            )}
          />
        </span>
      </a>
    </li>
  );
}

function DetailRow({
  icon,
  label,
  children,
}: {
  icon: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 border-t border-line py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-canvas">
        <Icon name={icon} className="size-[18px] text-teal" />
      </span>
      <div className="min-w-0">
        <span className="block text-xs font-semibold tracking-[0.06em] text-ink-subtle uppercase">
          {label}
        </span>
        <span className="block text-[15px] font-semibold break-words text-primary">{children}</span>
      </div>
    </li>
  );
}

function BusinessDetails() {
  const { contact, location, social } = company;
  const details = copy.details;
  return (
    <aside
      aria-labelledby="business-details"
      className="relative overflow-hidden rounded-[24px] bg-surface p-5 sm:p-7"
    >
      <Topo name="faq-card" className="opacity-70" />
      <div className="relative">
        <h2 id="business-details" className="text-xl font-bold text-primary">
          {details.title}
        </h2>
        <ul className="mt-3">
          <DetailRow icon="map-pin" label="Location">
            {location.country}
          </DetailRow>
          <DetailRow icon="phone" label="Phone">
            <a href={telLink(contact.phone)} className="hover:text-teal-text">
              {contact.phone}
            </a>
          </DetailRow>
          {contact.whatsapp && (
            <DetailRow icon="chat" label="WhatsApp">
              <a
                href={whatsappLink(contact.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-teal-text"
              >
                {details.whatsapp}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </DetailRow>
          )}
          <DetailRow icon="mail" label="Email">
            <a href={`mailto:${contact.email}`} className="hover:text-teal-text">
              {contact.email}
            </a>
          </DetailRow>
          <DetailRow icon="globe" label="Website">
            <a href={details.website.href} className="hover:text-teal-text">
              {details.website.label}
            </a>
          </DetailRow>
        </ul>
        <div className="mt-[18px] border-t border-line pt-4">
          <h3 className="font-sans text-xs font-bold tracking-[0.14em] text-ink-subtle uppercase">
            {details.follow}
          </h3>
          <ul className="mt-2.5 flex gap-2.5">
            {social.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${company.name} on ${item.label} (opens in a new tab)`}
                  className="flex size-11 items-center justify-center rounded-full border border-divider bg-canvas text-primary transition-colors hover:border-teal hover:text-teal-text"
                >
                  <Icon name={item.icon} className="size-[18px]" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
