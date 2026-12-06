import { company } from "@content/company";
import { submitContactMessage } from "@/lib/contact/service";
import { handleSubmission } from "@/lib/http/submission-handler";

export async function POST(request: Request) {
  return handleSubmission(request, (body, { mailer, settings }) =>
    submitContactMessage(body, { mailer, mail: settings, companyName: company.name }),
  );
}
