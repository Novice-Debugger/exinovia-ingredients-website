"use client";

import { useState } from "react";
import type { FieldErrors } from "@/lib/forms/fields";
import type { SubmissionResponse } from "@/lib/forms/submission";

type Status = "idle" | "submitting" | "success" | "error";

/** POSTs JSON to a form endpoint and tracks status, field errors and a general message. */
export function useSubmission(endpoint: string) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [reference, setReference] = useState<string | undefined>();

  async function submit(body: unknown): Promise<SubmissionResponse> {
    setStatus("submitting");
    setMessage(null);
    let result: SubmissionResponse;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      result = (await response.json()) as SubmissionResponse;
    } catch {
      result = {
        ok: false,
        message: "We couldn't reach the server. Check your connection and try again.",
      };
    }

    if (result.ok) {
      setStatus("success");
      setFieldErrors({});
      setReference(result.reference);
    } else {
      setStatus("error");
      setMessage(result.message);
      setFieldErrors(result.fieldErrors ?? {});
    }
    return result;
  }

  return { status, message, fieldErrors, setFieldErrors, reference, submit };
}
