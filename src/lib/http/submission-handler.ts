import { company } from "@content/company";
import { microcopy } from "@content/microcopy";
import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { getCatalog } from "@/lib/catalog";
import { hashClientIp } from "@/lib/enquiry/client-hash";
import { submitEnquiry } from "@/lib/enquiry/service";
import { getEnquiryStore, StoreConfigError, type EnquiryStore } from "@/lib/enquiry/store";
import type { SubmissionResponse } from "@/lib/forms/submission";
import { createMailer, MailConfigError, readMailSettings, type Mailer } from "@/lib/mail";

const MAX_BODY_BYTES = 64 * 1024;

const json = (body: SubmissionResponse, status: number) => NextResponse.json(body, { status });

/**
 * HTTP plumbing for every enquiry family: body limit, JSON parsing, storage and mail configuration,
 * and mapping service outcomes to status codes. Missing email configuration does not block
 * registration; a missing database does (enquiries must never exist only in an email).
 */
export async function handleEnquiryRequest(
  request: Request,
  kindId: string,
): Promise<NextResponse> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return json({ ok: false, message: "Request is too large." }, 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, message: "Invalid request body." }, 400);
  }

  let store: EnquiryStore;
  try {
    store = getEnquiryStore();
  } catch (error) {
    if (error instanceof StoreConfigError) {
      console.error(`[enquiry] ${error.message}`);
      return json({ ok: false, message: microcopy.errorTitle }, 503);
    }
    throw error;
  }

  let mailer: Mailer | null = null;
  let mail = { from: "", recipients: [] as string[] };
  try {
    const settings = readMailSettings();
    mailer = createMailer(settings.provider);
    mail = settings;
  } catch (error) {
    if (!(error instanceof MailConfigError)) throw error;
    console.error(`[enquiry] Mail is not configured: ${error.message}`);
  }

  try {
    const result = await submitEnquiry(kindId, body, {
      catalog: getCatalog(),
      store,
      mailer,
      mail,
      company: { name: company.name, email: company.contact.email, phone: company.contact.phone },
      siteUrl: siteConfig.url,
      crmUrl: siteConfig.crmUrl,
      ipHash: hashClientIp(request.headers, process.env.IP_HASH_SALT ?? "exinovia-enquiries"),
    });
    if (result.ok) return json({ ok: true, reference: result.reference }, 200);
    switch (result.reason) {
      case "invalid":
        return json(
          {
            ok: false,
            message: "Please check the highlighted fields.",
            fieldErrors: result.fieldErrors,
          },
          400,
        );
      case "rate_limited":
        return json({ ok: false, message: microcopy.rateLimited }, 429);
      case "unknown_kind":
        return json({ ok: false, message: "Unknown enquiry type." }, 404);
    }
  } catch (error) {
    console.error("[enquiry] registration failed", error);
    return json({ ok: false, message: microcopy.errorTitle }, 500);
  }
}
