import { company } from "@content/company";
import { createMailer, readMailSettings } from "@/lib/mail";
import type { SendOptions } from "./rfqs";

/** The address part of "Name <address>". */
const addressOf = (from: string) => from.match(/<([^>]+)>/)?.[1]?.trim() ?? from.trim();

export const rfqCompany = {
  name: company.name,
  email: company.contact.email,
  phone: company.contact.phone,
  website: "www.exinovia.com",
};

/**
 * How RFQs are sent: through the site's mail provider (the one that sends enquiry notifications),
 * shown as from "Exinovia Ingredients", with replies going to contact@exinovia.com.
 * RFQ_FROM and RFQ_REPLY_TO override these.
 */
export function rfqSendOptions(sender: { name: string; email: string }): SendOptions {
  const settings = readMailSettings();
  return {
    mailer: createMailer(settings.provider),
    from: process.env.RFQ_FROM?.trim() || `${company.name} <${addressOf(settings.from)}>`,
    replyTo: process.env.RFQ_REPLY_TO?.trim() || company.contact.email,
    sender,
    company: rfqCompany,
  };
}
