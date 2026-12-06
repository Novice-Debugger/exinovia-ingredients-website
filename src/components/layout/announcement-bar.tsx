import { company } from "@content/company";
import { Mail, Phone } from "lucide-react";
import { Container } from "@/components/ui/container";
import { quoteConfig } from "@/config/quote";
import { telLink } from "@/lib/utils";

export function AnnouncementBar() {
  return (
    <div className="bg-primary text-xs text-primary-foreground/90 sm:text-sm">
      <Container className="flex h-9 items-center justify-center gap-6 md:justify-between">
        <p>
          Any quantity from <strong className="text-white">{quoteConfig.minimumOrderLabel}</strong>{" "}
          · Free quotes {company.responseTime}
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
