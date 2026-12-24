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
      {/*
        The navy band holds the three cards on phones. From `md` the cards sit below the heading and
        the band ends 110 px down them: the middle grid row is that overlap.
      */}
      <div className="grid grid-rows-[auto_auto] md:grid-rows-[auto_110px_auto]">
        <div
          aria-hidden="true"
          className="col-start-1 row-start-1 row-end-3 rounded-b-[28px] bg-[linear-gradient(180deg,#204b8a_0%,#1c5f98_52%,#21a8c1_100%)] sm:mx-8 md:rounded-b-[40px]"
        />
        <Container
          size="wide"
          className="on-navy relative col-start-1 row-start-1 pt-4 text-white md:-mb-[5px] md:pt-[26px] lg:mb-0 lg:pb-10"
        >
          <div className="md:px-8 lg:px-2">
            <Breadcrumbs tone="dark" items={[{ label: copy.breadcrumb, href: "/contact" }]} />
            <p className="mt-5 flex items-center gap-2.5 text-xs font-bold tracking-[0.16em] text-cyan-light uppercase md:mt-[30px]">
              <span aria-hidden="true" className="h-0.5 w-6 bg-cyan-light" />
              {copy.eyebrow}
            </p>
            <h1 className="mt-3 text-[34px] leading-[1.1] font-bold tracking-[-0.02em] text-white md:mt-4 md:text-[43px] md:leading-[1.08] lg:text-[54px]">
              {copy.title}{" "}
              <span className="font-accent font-light text-cyan-light italic">
                {copy.titleAccent}
              </span>
            </h1>
            {/* White 80% as designed; 90% on tablets, where the lower, lighter part of the band sits behind the text (AA). */}
            <p className="mt-3 max-w-[640px] text-[15px] leading-[1.6] text-white/80 md:mt-4 md:text-lg md:text-white/90 lg:text-white/80">
              {copy.intro}
            </p>
          </div>
        </Container>
        <Container
          size="wide"
          className="relative col-start-1 row-start-2 pt-5 pb-7 md:row-end-4 md:pt-0 md:pb-0"
        >
          <ul className="on-white grid gap-2.5 md:grid-cols-3 md:gap-3.5 lg:gap-4">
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
        className="grid items-start gap-5 pt-7 md:gap-8 md:pt-14 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
      >
        <ContactForm />
        <BusinessDetails />
      </Container>

      <Container size="wide" className="pt-7 pb-4 md:pt-14">
        <section aria-labelledby="quick-answers" className="motion-rise">
          <h2 id="quick-answers" className="text-xl font-bold text-primary md:text-[22px]">
            {copy.quickAnswers.title}
          </h2>
          <ul className="motion-stagger mt-3 grid gap-3 md:mt-4 md:grid-cols-3">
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
          "group flex h-full items-center gap-3.5 rounded-[18px] border p-4 shadow-[0_24px_44px_-34px_rgb(12_30_60/0.6)] transition-transform hover:-translate-y-0.5 md:flex-col md:items-stretch md:gap-0 md:rounded-[22px] md:p-[22px] lg:p-[26px]",
          highlight
            ? "border-line bg-canvas md:border-primary md:bg-primary"
            : "border-line bg-canvas",
        )}
      >
        <span
          className={cn(
            "flex size-[46px] shrink-0 items-center justify-center rounded-[14px] md:size-[52px] md:rounded-2xl",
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
              "block text-[12.5px] font-semibold md:text-sm",
              highlight ? "text-teal-text md:text-cyan-light" : "text-ink-subtle",
            )}
          >
            {label}
          </span>
          <span
            className={cn(
              "block font-display text-[16.5px] leading-snug font-bold break-words md:text-base md:whitespace-nowrap lg:text-xl lg:whitespace-normal xl:text-[22px]",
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
    <li className="flex items-start gap-3 border-t border-line py-3">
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
      className="motion-rise relative overflow-hidden rounded-[24px] bg-surface p-[22px] md:p-7"
    >
      <Topo name="contact-details" className="opacity-70" />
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
