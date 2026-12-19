import { company } from "@content/company";
import { MessageCircle } from "lucide-react";
import { siteConfig } from "@/config/site";
import { whatsappLink } from "@/lib/utils";

export function WhatsAppButton() {
  const number = company.contact.whatsapp;
  if (!siteConfig.features.whatsappButton || !number) return null;
  return (
    <a
      href={whatsappLink(
        number,
        `Hello ${company.name}, I would like to discuss an ingredient requirement.`,
      )}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed right-4 bottom-4 lift-for-enquiry-bar z-30 inline-flex size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-lg transition-transform hover:scale-105 sm:right-6 sm:bottom-6"
    >
      <MessageCircle className="size-7" aria-hidden="true" />
      <span className="sr-only">Chat with us on WhatsApp</span>
    </a>
  );
}
