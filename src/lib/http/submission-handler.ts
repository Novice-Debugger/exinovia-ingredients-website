import { NextResponse } from "next/server";
import type { SubmissionResponse, SubmissionResult } from "@/lib/forms/submission";
import {
  createMailer,
  MailConfigError,
  readMailSettings,
  type MailSettings,
  type Mailer,
} from "@/lib/mail";

const MAX_BODY_BYTES = 64 * 1024;

const json = (body: SubmissionResponse, status: number) => NextResponse.json(body, { status });

/**
 * Shared HTTP plumbing for form endpoints: body size limit, JSON parsing, mail configuration,
 * and mapping service results/failures to status codes. Route handlers stay one-liners.
 */
export async function handleSubmission(
  request: Request,
  submit: (
    body: unknown,
    mail: { mailer: Mailer; settings: MailSettings },
  ) => Promise<SubmissionResult>,
): Promise<NextResponse> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return json({ ok: false, message: "Request is too large." }, 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, message: "Invalid request body." }, 400);
  }

  let settings: MailSettings;
  try {
    settings = readMailSettings();
  } catch (error) {
    if (error instanceof MailConfigError) {
      console.error(`[forms] Mail is not configured: ${error.message}`);
      return json({ ok: false, message: "We couldn't send your request right now." }, 503);
    }
    throw error;
  }

  try {
    const result = await submit(body, { mailer: createMailer(settings.provider), settings });
    if (result.ok) return json({ ok: true, reference: result.reference }, 200);
    return json(
      {
        ok: false,
        message: "Please check the highlighted fields.",
        fieldErrors: result.fieldErrors,
      },
      400,
    );
  } catch (error) {
    console.error("[forms] Failed to deliver submission", error);
    return json({ ok: false, message: "We couldn't send your request right now." }, 502);
  }
}
