import { company } from "@content/company";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Topo } from "@/components/ui/topo";
import { enquiryLink } from "@/config/navigation";
import { cn, telLink, whatsappLink } from "@/lib/utils";

/** "Still have a question?" panel beside the FAQ and legal pages: phone, email, WhatsApp. */
export function ContactCard({
  title = "Still have a question?",
  body = "Talk to our team directly.",
  className,
}: {
  title?: string;
  body?: string;
  className?: string;
}) {
  const { contact } = company;
  return (
    <div className={cn("relative overflow-hidden rounded-[22px] bg-surface p-6", className)}>
      <Topo name="faq-card" className="opacity-75" />
      <div className="relative">
        <p className="font-display text-[17px] font-bold text-primary">{title}</p>
        <p className="mt-1 text-[14.5px] text-ink-subtle">{body}</p>
        <ul className="mt-4 flex flex-col items-start gap-2.5 text-[15px] font-semibold text-primary">
          <li>
            <a
              href={telLink(contact.phone)}
              className="inline-flex items-center gap-2.5 hover:text-teal"
            >
              <Icon name="phone" strokeWidth={1.75} className="size-[18px] text-teal" />
              {contact.phone}
            </a>
          </li>
          <li>
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex items-center gap-2.5 break-all hover:text-teal"
            >
              <Icon name="mail" strokeWidth={1.75} className="size-[18px] shrink-0 text-teal" />
              {contact.email}
            </a>
          </li>
          {contact.whatsapp && (
            <li>
              <a
                href={whatsappLink(contact.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 text-whatsapp-strong hover:underline"
              >
                <Icon name="chat" strokeWidth={1.75} className="size-[18px]" />
                WhatsApp us
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          )}
        </ul>
        <Link
          href={enquiryLink.href}
          className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-[14.5px] font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          {enquiryLink.label}
          <Icon name="arrow-right" strokeWidth={2} className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
