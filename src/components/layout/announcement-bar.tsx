import { company } from "@content/company";
import { Mail, Phone } from "lucide-react";
import { Container } from "@/components/ui/container";
import { telLink } from "@/lib/utils";

const points = ["Customisable quantities", "Adaptable packaging", "Custom ingredient sourcing"];

export function AnnouncementBar() {
  return (
    <div className="bg-primary text-xs text-primary-foreground/85 sm:text-sm">
      <Container className="flex h-9 items-center justify-center gap-6 md:justify-between">
        <p className="truncate">
          {points.map((point, index) => (
            <span key={point} className={index > 0 ? "hidden sm:inline" : undefined}>
              {index > 0 && <span className="mx-2 text-white/40">·</span>}
              {point}
            </span>
          ))}
        </p>
        <div className="hidden items-center gap-5 md:flex">
          <a
            href={telLink(company.contact.phone)}
            className="inline-flex items-center gap-1.5 hover:text-white"
          >
            <Phone className="size-3.5" aria-hidden="true" /> {company.contact.phone}
          </a>
          <a
            href={`mailto:${company.contact.email}`}
            className="inline-flex items-center gap-1.5 hover:text-white"
          >
            <Mail className="size-3.5" aria-hidden="true" /> {company.contact.email}
          </a>
        </div>
      </Container>
    </div>
  );
}
