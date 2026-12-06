import { company } from "@content/company";
import { siteConfig } from "@/config/site";
import { getCatalog } from "@/lib/catalog";
import { handleSubmission } from "@/lib/http/submission-handler";
import { submitQuoteRequest } from "@/lib/quote/service";

export async function POST(request: Request) {
  return handleSubmission(request, (body, { mailer, settings }) =>
    submitQuoteRequest(body, {
      catalog: getCatalog(),
      mailer,
      mail: settings,
      companyName: company.name,
      siteUrl: siteConfig.url,
    }),
  );
}
