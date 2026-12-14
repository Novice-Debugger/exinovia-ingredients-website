import { company } from "@content/company";
import { NextResponse } from "next/server";
import { getEnquiryForm } from "@/config/forms";
import { submitEnquiry } from "@/lib/enquiry/service";
import { handleSubmission } from "@/lib/http/submission-handler";

/** One endpoint for every config-defined enquiry form (see `enquiryForms` in src/config/forms.ts). */
export async function POST(request: Request, context: RouteContext<"/api/enquiries/[form]">) {
  const { form: formId } = await context.params;
  const form = getEnquiryForm(formId);
  if (!form) return NextResponse.json({ ok: false, message: "Unknown form." }, { status: 404 });

  return handleSubmission(request, (body, { mailer, settings }) =>
    submitEnquiry(form, body, { mailer, mail: settings, companyName: company.name }),
  );
}
